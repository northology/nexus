import { createRequire as __nexusRequire } from 'node:module'; const require = __nexusRequire(import.meta.url);

// scripts/guard-loader.ts
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join as join2, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// core/names.ts
var NAME_PATTERN = "^(?=.*[a-z]{3})[a-z][a-z0-9]*(?:-[a-z0-9]+)*$";
var NAME_RE = new RegExp(NAME_PATTERN, "u");
function isReadableName(value) {
  return typeof value === "string" && value.length <= 64 && NAME_RE.test(value);
}
function finishGatePattern(phase, ending = "") {
  const escaped = phase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^finish-${escaped}(?:-(?:[2-9]|[1-9][0-9]+))?${ending}$`);
}
function pauseGatePattern(phase, ending = "") {
  const escaped = phase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^pause-${escaped}-([1-9][0-9]*)${ending}$`);
}

// core/harness.ts
var HARNESSES = ["claude-code", "codex", "antigravity"];
function currentHarness() {
  const built = typeof __NEXUS_HARNESS__ === "string" ? __NEXUS_HARNESS__ : void 0;
  return HARNESSES.includes(built ?? "") ? built : "claude-code";
}

// hooks/adapters/antigravity.ts
var record = (v) => typeof v === "object" && v !== null ? v : {};
var WRITE_TOOLS = {
  write_file: "Write",
  write_to_file: "Write",
  edit_file: "Edit",
  replace_file_content: "Edit",
  multi_replace_file_content: "Edit"
};
function workspace(raw) {
  const cwd = raw["cwd"];
  if (typeof cwd === "string" && cwd) return cwd;
  const paths = raw["workspacePaths"];
  return Array.isArray(paths) && typeof paths[0] === "string" ? paths[0] : void 0;
}
function firstOfPrompt(raw) {
  return record(raw)["invocationNum"] === 0;
}
function denial(reason) {
  return JSON.stringify({ decision: "deny", reason });
}
var antigravityAdapter = {
  harness: "antigravity",
  toGuardInputs(raw) {
    const o = record(raw);
    const call = record(o["toolCall"]);
    const name = call["name"];
    const args = record(call["args"]);
    const cwd = workspace(o);
    if (typeof name !== "string") return [];
    const write = WRITE_TOOLS[name];
    if (write) {
      const paths = [...new Set([args["Path"], args["TargetFile"]].filter((p) => typeof p === "string" && p.length > 0))];
      return paths.map((p) => ({ cwd, tool_name: write, tool_input: { file_path: p } }));
    }
    if (name === "run_command") {
      const command = args["CommandLine"];
      const shell = process.platform === "win32" ? "PowerShell" : "Bash";
      return typeof command === "string" && command ? [{ cwd, tool_name: shell, tool_input: { command } }] : [];
    }
    return [];
  },
  // Hooks run from the plugin's folder, so the process folder says nothing about the workspace: read any cwd or
  // workspacePaths the broken input still holds, and refuse when there are none.
  foldersFromText(raw) {
    const found = [];
    const push = (quoted) => {
      try {
        const path = JSON.parse(`"${quoted ?? ""}"`);
        if (path && !found.includes(path)) found.push(path);
      } catch {
      }
    };
    for (const m of raw.matchAll(/"cwd"\s*:\s*"((?:[^"\\]|\\.)*)"/g)) push(m[1]);
    for (const list of raw.matchAll(/"workspacePaths"\s*:\s*\[([^\]]*)/g)) {
      for (const item of (list[1] ?? "").matchAll(/"((?:[^"\\]|\\.)*)"/g)) push(item[1]);
    }
    return found.length ? found : null;
  },
  toGuardOutput(guardOutput) {
    if (!guardOutput) return JSON.stringify({ decision: "allow" });
    let reason = guardOutput;
    try {
      const r = record(record(JSON.parse(guardOutput))["hookSpecificOutput"])["permissionDecisionReason"];
      if (typeof r === "string") reason = r;
    } catch {
    }
    return denial(reason);
  },
  // Antigravity may ignore a non-zero exit, so a refusal is always a deny on stdout with exit 0.
  refusal: (message) => ({ code: 0, stdout: denial(message.trim()), stderr: "" }),
  toHookInput: (raw) => firstOfPrompt(raw) ? { cwd: workspace(record(raw)) } : null,
  // The hook speaks Claude Code's UserPromptSubmit JSON: unwrap its additionalContext into a system message, the step
  // agy keeps in the conversation without showing it as the user's words (agy-customizations hooks.md, read 2026-11-21).
  toHookOutput(text) {
    if (!text) return "{}";
    let message = text;
    try {
      const c = record(record(JSON.parse(text))["hookSpecificOutput"])["additionalContext"];
      if (typeof c === "string") message = c;
    } catch {
    }
    return JSON.stringify({ injectSteps: [{ systemMessage: { systemMessage: message } }] });
  },
  // PostToolUse returns only {}, so nothing a docs check says could reach the agent.
  toDocsInputs: () => []
};

// hooks/adapters/claude-code.ts
function claudeDeny(reason) {
  return JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } });
}
var claudeCodeAdapter = {
  harness: "claude-code",
  toGuardInputs: (raw) => [raw],
  // The guard already writes Claude Code's form: passed through untouched.
  toGuardOutput: (guardOutput) => guardOutput,
  // Exit 2 with the reason on stderr: Claude Code treats it as a block.
  refusal: (message) => ({ code: 2, stdout: "", stderr: message }),
  toHookInput: (raw) => typeof raw === "object" && raw !== null ? raw : {},
  toHookOutput: (text) => text,
  toDocsInputs: (raw) => [raw]
};

// hooks/adapters/codex.ts
import { isAbsolute, join } from "node:path";
var record2 = (v) => typeof v === "object" && v !== null ? v : {};
var HEADER = /^\*\*\* (Add File|Update File|Delete File|Move to): (.+?)\s*$/;
function patchFiles(patch) {
  const out = [];
  for (const line of patch.split(/\r?\n/)) {
    const m = HEADER.exec(line);
    if (m?.[1] && m[2]) out.push({ path: m[2], tool: m[1] === "Add File" ? "Write" : "Edit" });
  }
  return out;
}
var SHELL_TOOLS = /* @__PURE__ */ new Set(["Bash", "shell", "exec_command", "local_shell", "container.exec"]);
function commandOf(input) {
  const c = input["command"] ?? input["cmd"];
  if (typeof c === "string") return c || null;
  if (Array.isArray(c) && c.every((x) => typeof x === "string")) return c.at(-1) || null;
  return null;
}
function guardInputs(raw) {
  const o = record2(raw);
  const name = o["tool_name"];
  const input = record2(o["tool_input"]);
  const cwd = typeof o["cwd"] === "string" ? o["cwd"] : void 0;
  if (name === "apply_patch") {
    const patch = input["command"] ?? input["patch"] ?? input["input"];
    if (typeof patch !== "string") return [];
    return patchFiles(patch).map((f) => ({ cwd, tool_name: f.tool, tool_input: { file_path: cwd && !isAbsolute(f.path) ? join(cwd, f.path) : f.path } }));
  }
  if (name === "Edit" || name === "Write") {
    const rawPaths = [...new Set([input["file_path"], input["path"]].filter((p) => typeof p === "string" && p.length > 0))];
    return rawPaths.map((rawPath) => {
      const filePath = cwd && !isAbsolute(rawPath) ? join(cwd, rawPath) : rawPath;
      return { cwd, tool_name: name, tool_input: { file_path: filePath } };
    });
  }
  if (typeof name === "string" && SHELL_TOOLS.has(name)) {
    const command = commandOf(input);
    const shell = process.platform === "win32" ? "PowerShell" : "Bash";
    return command ? [{ cwd, tool_name: shell, tool_input: { command } }] : [];
  }
  return [];
}
var codexAdapter = {
  harness: "codex",
  toGuardInputs: guardInputs,
  // Codex reads Claude Code's PreToolUse deny form as it is.
  toGuardOutput: (guardOutput) => guardOutput,
  // On codex-cli 0.162.0 a hook that exits 1 or 2, times out or prints non-JSON lets the call through (the Codex spike):
  // only a deny on stdout blocks, so a refusal is always one, with exit 0.
  refusal: (message) => ({ code: 0, stdout: claudeDeny(message.trim()), stderr: "" }),
  toHookInput: (raw) => ({ cwd: record2(raw)["cwd"] }),
  // UserPromptSubmit's plain stdout becomes context, as in Claude Code.
  toHookOutput: (text) => text,
  toDocsInputs(raw) {
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return [];
    }
    return guardInputs(parsed).filter((i) => i.tool_name === "Write" || i.tool_name === "Edit").map((i) => JSON.stringify(i));
  }
};

// hooks/adapters/index.ts
var ADAPTERS = { "claude-code": claudeCodeAdapter, codex: codexAdapter, antigravity: antigravityAdapter };
function adapterFor(h) {
  const a = ADAPTERS[h];
  if (!a) throw new Error(`nexus has no hook adapter for ${h}`);
  return a;
}

// scripts/guard-loader.ts
var FILE_FIELDS = ["file_path", "notebook_path"];
var SHELL_TOOLS2 = /* @__PURE__ */ new Set(["Bash", "PowerShell", "Monitor"]);
var record3 = (v) => typeof v === "object" && v !== null ? v : {};
function driveSpelling(path, win) {
  if (!win) return path;
  const p = path.replace(/\\/g, "/");
  const m = /^\/(?:cygdrive\/|mnt\/)?([a-zA-Z])(?:\/|$)/.exec(p);
  return m ? `${m[1]}:/${p.slice(m[0].length)}` : path;
}
function candidateFolders(input, cwd, win = process.platform === "win32") {
  const o = record3(input);
  const session = typeof o["cwd"] === "string" && o["cwd"] ? o["cwd"] : cwd;
  const out = [session];
  const toolInput = record3(o["tool_input"]);
  for (const field of FILE_FIELDS) {
    const v = toolInput[field];
    if (typeof v === "string" && v) out.push(dirname(resolve(session, driveSpelling(v, win))));
  }
  return out;
}
function* foldersUp(start) {
  let dir = resolve(start);
  for (; ; ) {
    yield dir;
    const parent = dirname(dir);
    if (parent === dir) return;
    dir = parent;
  }
}
function hasBuildDir(folder) {
  for (const dir of foldersUp(folder)) if (existsSync(join2(dir, ".build"))) return true;
  return false;
}
var readRaw = (file) => record3(JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, "")));
var ALWAYS_WALLED_LITERALS = [".answers.json", ".resumed.json", "change-queue.json", "build.json"];
function inProgress(builds, name) {
  try {
    const build = readRaw(join2(builds, name, "build.json"));
    const phase = build["phase"] ?? name;
    if (!isReadableName(phase)) return true;
    const gates = join2(builds, name, "gates");
    if (build["stage"] === "close-out") {
      const finish = finishGatePattern(phase, "\\.answers\\.json");
      return !readdirSync(gates).some((file) => {
        if (!finish.test(file)) return false;
        const answers = readRaw(join2(gates, file));
        return answers["gate"] === file.slice(0, -".answers.json".length) && answers["decision"] === "approve";
      });
    }
    const paused = record3(build["paused"]);
    const gate = paused["gate"];
    const at = paused["at"];
    if (typeof gate === "string" && typeof at === "string" && pauseGatePattern(phase).test(gate)) {
      if (existsSync(join2(gates, `${gate}.resumed.json`))) return true;
      const request = readRaw(join2(gates, `${gate}.json`));
      if (request["type"] !== "approve" || request["step"] !== void 0 || request["permit"] !== void 0) return true;
      const answers = readRaw(join2(gates, `${gate}.answers.json`));
      if (answers["gate"] === gate && answers["decision"] === "approve") return false;
    }
    return true;
  } catch {
    return true;
  }
}
function buildInProgress(folder) {
  for (const dir of foldersUp(folder)) {
    const builds = join2(dir, ".build");
    if (!existsSync(builds)) continue;
    let names;
    try {
      names = readdirSync(builds, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith(".")).map((e) => e.name);
    } catch {
      return true;
    }
    if (names.some((name) => inProgress(builds, name))) return true;
  }
  return false;
}
function refusalMessage(e) {
  const first = (e instanceof Error ? e.message : String(e)).split("\n")[0] ?? "";
  return `The nexus wall couldn't run, so it refused this write. Run \`nexus doctor guard\` to see why. (${first})
`;
}
async function runLoader(raw, deps) {
  const adapter = deps.adapter ?? claudeCodeAdapter;
  let input = null;
  let failure = raw instanceof Error ? raw : null;
  if (typeof raw === "string") {
    try {
      input = JSON.parse(raw || "{}");
    } catch (e) {
      failure = e;
    }
  }
  const inputs = failure ? [] : adapter.toGuardInputs(input);
  let found = inputs.flatMap((i) => candidateFolders(i, deps.cwd, deps.win));
  if (failure && adapter.foldersFromText) {
    const placed = adapter.foldersFromText(typeof raw === "string" ? raw : "");
    if (placed === null) return adapter.refusal("The nexus wall couldn't tell which workspace this call is in, so it refused it. Run `nexus doctor guard` to see why.\n");
    found = placed;
  }
  const folders = found.length ? [...new Set(found)] : [deps.cwd];
  const allow = { code: 0, stdout: adapter.toGuardOutput(""), stderr: "" };
  const shell = inputs.some((i) => {
    const tool = record3(i)["tool_name"];
    return typeof tool === "string" && SHELL_TOOLS2.has(tool);
  });
  if (!failure && !shell && !folders.some(hasBuildDir)) return allow;
  try {
    if (failure) throw failure;
    const { runGuard } = await deps.load();
    for (const i of inputs) {
      const out = runGuard(i, { home: deps.home, win: deps.win, now: deps.now });
      if (out) return { code: 0, stdout: adapter.toGuardOutput(out), stderr: "" };
    }
    return allow;
  } catch (e) {
    if (folders.some(buildInProgress)) return adapter.refusal(refusalMessage(e));
    const rawLower = typeof raw === "string" ? raw.toLowerCase().replace(/\\\\/g, "/") : "";
    if (folders.some(hasBuildDir) && ALWAYS_WALLED_LITERALS.some((lit) => rawLower.includes(lit))) {
      return adapter.refusal(refusalMessage(e));
    }
    return allow;
  }
}
function readStdin() {
  return new Promise((done, fail) => {
    if (process.stdin.isTTY) {
      done("");
      return;
    }
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => data += chunk);
    process.stdin.on("end", () => done(data));
    process.stdin.on("error", fail);
  });
}
var entry = process.argv[1] ?? "";
if (/[\\/]guard\.mjs$/.test(entry)) {
  const raw = await readStdin().catch((e) => e instanceof Error ? e : new Error(String(e)));
  const r = await runLoader(raw, {
    cwd: process.cwd(),
    load: () => import(pathToFileURL(join2(dirname(entry), "guard-core.mjs")).href),
    home: homedir(),
    win: process.platform === "win32",
    now: /* @__PURE__ */ new Date(),
    adapter: adapterFor(currentHarness())
  });
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  process.exitCode = r.code;
}
export {
  buildInProgress,
  candidateFolders,
  hasBuildDir,
  runLoader
};
