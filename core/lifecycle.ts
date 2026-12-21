import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { checkAnswers } from './answers.ts';
import { readBuild, setStage, writeBuild } from './build.ts';
import { NexusError } from './errors.ts';
import { gatePath, readGate } from './gates.ts';
import { git, gitTry, insideGit } from './git.ts';
import { abandonGatePattern, finishGatePattern, isReadableName, pauseGatePattern } from './names.ts';
import { BUILD_DIR, buildPath, listBuilds } from './paths.ts';
import { currentPhase, phasesOf } from './phases.ts';
import { validate } from './schemas.ts';
import { readJson, stripBom, writeJson } from './store.ts';
import type { AbandonResult, Build, GateAnswers } from './types.ts';

const ANSWERS_FILE = '.answers.json';
const ANSWERS_ENDING = '\\.answers\\.json';
const RESUMED_FILE = '.resumed.json';

export function finishGateName(build: Build): string {
  return `finish-${currentPhase(build)}`;
}

export function resumedMarkerPath(root: string, name: string, gate: string): string {
  return buildPath(root, name, 'gates', `${gate}${RESUMED_FILE}`);
}

/** True only when the cockpit answered this approve gate with approve, with no step/permit when lifecycle-gated, and the answers fit. */
function approvedApproveGate(root: string, name: string, gate: string, disallowPermit = false): boolean {
  try {
    const request = readGate(root, name, gate);
    const file = gatePath(root, name, gate, true);
    if (request.type !== 'approve' || !existsSync(file)) return false;
    if (disallowPermit && (request.permit || request.step !== undefined)) return false;
    const data = readJson(file);
    if (validate('gate-answers', data).length) return false;
    const answers = data as GateAnswers;
    return answers.decision === 'approve' && checkAnswers(request, answers).length === 0;
  } catch {
    return false;
  }
}

/**
 * True only when the cockpit answered one of the current phase's finish gates with approve: finish-<phase>, or
 * finish-<phase>-<n> when a sent-back finish gate was reopened.
 */
export function finishApproved(root: string, name: string): boolean {
  try {
    const pattern = finishGatePattern(currentPhase(readBuild(root, name)), ANSWERS_ENDING);
    return readdirSync(buildPath(root, name, 'gates'))
      .filter((file) => pattern.test(file))
      .some((file) => approvedApproveGate(root, name, file.slice(0, -ANSWERS_FILE.length)));
  } catch {
    return false;
  }
}

/**
 * Moving to close-out lowers the wall, so it needs the user's approval in the cockpit; it also ends the phase.
 * Close-out is one-way: only `phase start` leaves it, so one approval can't lower the wall twice.
 * A paused build must be resumed before its stage can change.
 */
export function changeStage(root: string, name: string, stage: string, now: string): Build {
  const build = readBuild(root, name);
  if (build.paused) {
    throw new NexusError(`Build "${name}" is paused (${build.paused.gate}). Run \`nexus resume\` before changing stage, or \`nexus abandon ${name}\` to abandon it.`, 409);
  }
  if (build.stage === 'close-out' && stage !== 'close-out') {
    throw new NexusError(`Phase "${currentPhase(build)}" is closed. Start the next phase with \`nexus phase start <name>\`.`, 409);
  }
  if (stage !== 'close-out') return setStage(root, name, stage);
  if (!finishApproved(root, name)) {
    const gate = finishGateName(build);
    throw new NexusError(`A phase moves to close-out only after the user approves the "${gate}" gate in the cockpit. Open that approve gate first. A sent-back finish gate is reopened as "${gate}-2" (then -3, …).`, 409);
  }
  const phases = phasesOf(build);
  const last = phases.at(-1);
  if (last && last.finished === null) last.finished = now;
  const next: Build = { ...build, stage: 'close-out', phase: currentPhase(build), phases };
  writeBuild(root, next);
  return next;
}

function readRaw(file: string): Record<string, unknown> | null {
  const data: unknown = JSON.parse(stripBom(readFileSync(file, 'utf8')));
  return typeof data === 'object' && data !== null && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
}

/**
 * Raw-JSON paused check matching scripts/guard-loader.ts: a build counts as paused ONLY when build.paused names a
 * valid pause-<phase>-<n> gate whose request is a plain approve gate, whose cockpit answers say approve, and whose
 * walled .resumed.json marker does NOT exist.
 */
function rawPaused(root: string, name: string, build: Record<string, unknown> | null): boolean {
  if (!build || build['stage'] === 'close-out') return false;
  const paused = build['paused'];
  if (typeof paused !== 'object' || paused === null || Array.isArray(paused)) return false;
  const gate = (paused as Record<string, unknown>)['gate'];
  const at = (paused as Record<string, unknown>)['at'];
  if (typeof gate !== 'string' || typeof at !== 'string') return false;
  const phase = build['phase'] ?? name;
  if (!isReadableName(phase) || !pauseGatePattern(phase).test(gate)) return false;
  const gates = join(root, BUILD_DIR, name, 'gates');
  if (existsSync(join(gates, `${gate}${RESUMED_FILE}`))) return false;
  const request = readRaw(join(gates, `${gate}.json`));
  if (request?.['type'] !== 'approve' || request['step'] !== undefined || request['permit'] !== undefined) return false;
  const answers = readRaw(join(gates, `${gate}${ANSWERS_FILE}`));
  return answers?.['gate'] === gate && answers['decision'] === 'approve';
}

function rawFinished(root: string, name: string, build: Record<string, unknown> | null): boolean {
  if (build?.['stage'] !== 'close-out') return false;
  const phase = build['phase'] ?? name;
  if (!isReadableName(phase)) return false;
  const gates = join(root, BUILD_DIR, name, 'gates');
  const pattern = finishGatePattern(phase, ANSWERS_ENDING);
  return readdirSync(gates).some((file) => {
    if (!pattern.test(file)) return false;
    const answers = readRaw(join(gates, file));
    return answers?.['gate'] === file.slice(0, -ANSWERS_FILE.length) && answers['decision'] === 'approve';
  });
}

/** True only when the build is validly paused (approved pause gate + no .resumed.json marker). */
export function isPausedBuild(root: string, name: string): boolean {
  try {
    const build = readRaw(join(root, BUILD_DIR, name, 'build.json'));
    return rawPaused(root, name, build);
  } catch {
    return false;
  }
}

/**
 * Unfinished builds (both active and validly paused): used where paused builds still occupy the checkout
 * (decommission conflict checks, Repo › Guardrails display).
 */
export function unfinishedBuilds(root: string): string[] {
  return listBuilds(root).filter((name) => {
    try {
      const build = readRaw(join(root, BUILD_DIR, name, 'build.json'));
      return !rawFinished(root, name, build);
    } catch {
      return true;
    }
  });
}

/**
 * Builds that still hold the wall up. A build counts as not holding the wall only when either (a) its stage is
 * close-out with an approved finish gate, OR (b) it is validly paused via an approved pause-<phase>-<n> gate with no
 * .resumed.json marker. Anything unreadable counts as active, so a failure never lowers the wall.
 */
export function activeBuilds(root: string): string[] {
  return listBuilds(root).filter((name) => {
    try {
      const build = readRaw(join(root, BUILD_DIR, name, 'build.json'));
      if (rawFinished(root, name, build)) return false;
      if (rawPaused(root, name, build)) return false;
      return true;
    } catch {
      return true;
    }
  });
}

function nextPauseNumber(root: string, name: string, phase: string): number {
  const dir = buildPath(root, name, 'gates');
  if (!existsSync(dir)) return 1;
  const pattern = pauseGatePattern(phase);
  let max = 0;
  for (const file of readdirSync(dir)) {
    const base = file.replace(/\.(?:answers|resumed)\.json$/, '').replace(/\.json$/, '');
    const m = pattern.exec(base);
    if (m?.[1]) max = Math.max(max, Number(m[1]));
  }
  return max + 1;
}

/**
 * Pauses an active build once the user approves a numbered `pause-<phase>-<n>` approve gate in the cockpit.
 * Refuses if already paused, closed out, unapproved, or if `.resumed.json` already consumed that gate.
 */
export function pauseBuild(root: string, name: string, gate: string | undefined, now: string): { build: Build; gate: string } {
  const build = readBuild(root, name);
  if (build.stage === 'close-out') throw new NexusError(`Build "${name}" is in close-out and cannot be paused.`, 409);
  if (build.paused) throw new NexusError(`Build "${name}" is already paused (${build.paused.gate}).`, 409);
  const phase = currentPhase(build);
  const pattern = pauseGatePattern(phase);
  let chosen = gate;
  if (!chosen) {
    const dir = buildPath(root, name, 'gates');
    const candidates = existsSync(dir)
      ? readdirSync(dir)
          .filter((f) => f.endsWith(ANSWERS_FILE))
          .map((f) => f.slice(0, -ANSWERS_FILE.length))
          .filter((g) => pattern.test(g) && !existsSync(resumedMarkerPath(root, name, g)) && approvedApproveGate(root, name, g, true))
          .sort((a, b) => Number(pattern.exec(a)?.[1] ?? 0) - Number(pattern.exec(b)?.[1] ?? 0))
      : [];
    chosen = candidates.at(-1);
  }
  if (!chosen) {
    const next = `pause-${phase}-${nextPauseNumber(root, name, phase)}`;
    throw new NexusError(`Pausing "${name}" requires an approved "${next}" gate in the cockpit. Open an approve gate named "${next}", wait for the user to approve it, then run \`nexus pause\`.`, 409);
  }
  if (!pattern.test(chosen)) {
    throw new NexusError(`Pause gate "${chosen}" must match "pause-${phase}-<n>" (n starting at 1).`, 409);
  }
  if (existsSync(resumedMarkerPath(root, name, chosen))) {
    const next = `pause-${phase}-${nextPauseNumber(root, name, phase)}`;
    throw new NexusError(`Pause gate "${chosen}" was already resumed and cannot be replayed. Open a new approve gate "${next}" in the cockpit.`, 409);
  }
  if (!approvedApproveGate(root, name, chosen, true)) {
    throw new NexusError(`Pause gate "${chosen}" is not approved in the cockpit.`, 409);
  }
  const gates = { ...build.gates };
  const prev = gates[chosen];
  gates[chosen] = { opened: prev?.opened ?? now, read: prev?.read ?? now };
  const next: Build = { ...build, gates, paused: { gate: chosen, at: now } };
  writeBuild(root, next);
  return { build: next, gate: chosen };
}

/**
 * Resumes a paused build: writes the walled `.build/<name>/gates/<gate>.resumed.json` marker so the pause approval
 * can never be replayed, records the pause cycle in `build.pauses`, and restores the build wall.
 */
export function resumeBuild(root: string, name: string, now: string): { build: Build; gate: string } {
  const build = readBuild(root, name);
  if (!build.paused) throw new NexusError(`Build "${name}" is not paused.`, 409);
  const { gate, at } = build.paused;
  writeJson(resumedMarkerPath(root, name, gate), { gate, resumed: now });
  const pauses = [...(build.pauses ?? []), { gate, pausedAt: at, resumedAt: now }];
  const { paused: _removed, ...rest } = build;
  const next: Build = { ...rest, pauses };
  writeBuild(root, next);
  return { build: next, gate };
}

function abandonRound(name: string, build: string): number {
  const m = new RegExp(`^abandon-${build.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:-([2-9]|[1-9][0-9]+))?$`).exec(name);
  return m ? Number(m[1] ?? 1) : 0;
}

const LOCKED_MOVE = new Set(['EPERM', 'EBUSY', 'EACCES']);

function waitMs(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function moveFolder(src: string, dest: string): void {
  for (let attempt = 0; ; attempt++) {
    try {
      renameSync(src, dest);
      return;
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code ?? '';
      if (LOCKED_MOVE.has(code) && attempt < 5) {
        waitMs(50 * (attempt + 1));
        continue;
      }
      if (code === 'EXDEV') {
        cpSync(src, dest, { recursive: true });
        rmSync(src, { recursive: true, force: true });
        return;
      }
      throw e;
    }
  }
}

function freeArchiveDir(root: string, name: string, date: string): { rel: string; abs: string } {
  const base = join(root, '.nexus', 'abandoned');
  mkdirSync(base, { recursive: true });
  for (let n = 1; ; n++) {
    const slug = n === 1 ? `${name}-${date}` : `${name}-${date}-${n}`;
    const abs = join(base, slug);
    if (!existsSync(abs)) return { rel: `.nexus/abandoned/${slug}`, abs };
  }
}

function renameAbandonedBranches(root: string, name: string, date: string, siblings: string[]): { from: string; to: string }[] {
  if (!insideGit(root)) return [];
  const prefix = `build/${name}`;
  const siblingPrefixes = siblings.map((s) => `build/${s}`);
  const belongsToSibling = (branch: string): boolean => siblingPrefixes.some((sp) => branch === sp || branch.startsWith(`${sp}-`));
  const listed = gitTry(root, ['for-each-ref', '--format=%(refname:short)', `refs/heads/${prefix}`, `refs/heads/${prefix}-*`]);
  if (!listed.ok || !listed.out) return [];
  const matching = listed.out
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((b) => (b === prefix || b.startsWith(`${prefix}-`)) && !belongsToSibling(b))
    .sort();
  if (!matching.length) return [];

  const allRes = gitTry(root, ['for-each-ref', '--format=%(refname:short)', 'refs/heads']);
  const allBranches = new Set(
    (allRes.ok ? allRes.out : '')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean),
  );
  let targetBase = `abandoned/${name}-${date}`;
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? `abandoned/${name}-${date}` : `abandoned/${name}-${date}-${n}`;
    const proposed = matching.map((b) => (b === prefix ? candidate : `${candidate}${b.slice(prefix.length)}`));
    if (proposed.every((p) => !allBranches.has(p))) {
      targetBase = candidate;
      break;
    }
  }
  const renamed: { from: string; to: string }[] = [];
  for (const from of matching) {
    const to = from === prefix ? targetBase : `${targetBase}${from.slice(prefix.length)}`;
    git(root, ['branch', '-m', from, to]);
    renamed.push({ from, to });
  }
  return renamed;
}

/**
 * Abandons a build once the user approves `abandon-<build>` (or `-2`, `-3`, …) in the cockpit: moves `.build/<build>/`
 * to gitignored `.nexus/abandoned/<build>-<date>/`, leaves `docs/governance/` untouched, cleans `.build/.gitattributes`
 * only when no sibling build remains, and renames local `build/<build>*` branches preserving suffixes.
 */
export function abandonBuild(root: string, name: string, opts: { gate?: string; now: string; date?: string }): AbandonResult {
  const build = readBuild(root, name);
  const pattern = abandonGatePattern(name);
  let chosen = opts.gate;
  if (!chosen) {
    const dir = buildPath(root, name, 'gates');
    const candidates = existsSync(dir)
      ? readdirSync(dir)
          .filter((f) => f.endsWith(ANSWERS_FILE))
          .map((f) => f.slice(0, -ANSWERS_FILE.length))
          .filter((g) => pattern.test(g) && approvedApproveGate(root, name, g, true))
          .sort((a, b) => abandonRound(a, name) - abandonRound(b, name))
      : [];
    chosen = candidates.at(-1);
  }
  if (!chosen) {
    throw new NexusError(`Abandoning "${name}" requires an approved "abandon-${name}" gate in the cockpit. Open an approve gate named "abandon-${name}", wait for the user to approve it, then run \`nexus abandon ${name}\`.`, 409);
  }
  if (!pattern.test(chosen)) {
    throw new NexusError(`Abandon gate "${chosen}" must be named "abandon-${name}" (or "abandon-${name}-2", …).`, 409);
  }
  if (!approvedApproveGate(root, name, chosen, true)) {
    throw new NexusError(`Abandon gate "${chosen}" is not approved in the cockpit.`, 409);
  }
  const gates = { ...build.gates };
  const prev = gates[chosen];
  gates[chosen] = { opened: prev?.opened ?? opts.now, read: prev?.read ?? opts.now };
  writeBuild(root, { ...build, gates });

  const date = opts.date ?? opts.now.slice(0, 10);
  const siblings = listBuilds(root).filter((b) => b !== name);
  const { rel, abs } = freeArchiveDir(root, name, date);
  const buildRoot = join(root, BUILD_DIR);
  const lastBuild = readdirSync(buildRoot).every((entry) => entry === name || entry === '.gitattributes');
  moveFolder(buildPath(root, name), abs);
  if (lastBuild) {
    try {
      rmSync(join(buildRoot, '.gitattributes'), { force: true });
      if (readdirSync(buildRoot).length === 0) rmSync(buildRoot, { recursive: true, force: true });
    } catch {
      // leave if held open on Windows
    }
  }
  const renamedBranches = renameAbandonedBranches(root, name, date, siblings);
  return { archive: rel, gate: chosen, renamedBranches };
}
