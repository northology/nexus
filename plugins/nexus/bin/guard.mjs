import { createRequire as __nexusRequire } from 'node:module'; const require = __nexusRequire(import.meta.url);

// scripts/guard-loader.ts
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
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

// scripts/guard-loader.ts
var FILE_FIELDS = ["file_path", "notebook_path"];
var SHELL_TOOLS = /* @__PURE__ */ new Set(["Bash", "PowerShell"]);
var record = (v) => typeof v === "object" && v !== null ? v : {};
function driveSpelling(path, win) {
  if (!win) return path;
  const p = path.replace(/\\/g, "/");
  const m = /^\/(?:cygdrive\/|mnt\/)?([a-zA-Z])(?:\/|$)/.exec(p);
  return m ? `${m[1]}:/${p.slice(m[0].length)}` : path;
}
function candidateFolders(input, cwd, win = process.platform === "win32") {
  const o = record(input);
  const session = typeof o["cwd"] === "string" && o["cwd"] ? o["cwd"] : cwd;
  const out = [session];
  const toolInput = record(o["tool_input"]);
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
  for (const dir of foldersUp(folder)) if (existsSync(join(dir, ".build"))) return true;
  return false;
}
var readRaw = (file) => record(JSON.parse(readFileSync(file, "utf8")));
function inProgress(builds, name) {
  try {
    const build = readRaw(join(builds, name, "build.json"));
    if (build["stage"] !== "close-out") return true;
    const phase = build["phase"] ?? name;
    if (!isReadableName(phase)) return true;
    const finish = finishGatePattern(phase, "\\.answers\\.json");
    const gates = join(builds, name, "gates");
    return !readdirSync(gates).some((file) => {
      if (!finish.test(file)) return false;
      const answers = readRaw(join(gates, file));
      return answers["gate"] === file.slice(0, -".answers.json".length) && answers["decision"] === "approve";
    });
  } catch {
    return true;
  }
}
function buildInProgress(folder) {
  for (const dir of foldersUp(folder)) {
    const builds = join(dir, ".build");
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
var silent = { code: 0, stdout: "", stderr: "" };
function refused(e) {
  const first = (e instanceof Error ? e.message : String(e)).split("\n")[0] ?? "";
  return { code: 2, stdout: "", stderr: `The nexus wall couldn't run, so it refused this write. Run \`nexus doctor guard\` to see why. (${first})
` };
}
async function runLoader(raw, deps) {
  let input = null;
  let failure = raw instanceof Error ? raw : null;
  if (typeof raw === "string") {
    try {
      input = JSON.parse(raw || "{}");
    } catch (e) {
      failure = e;
    }
  }
  const folders = failure ? [deps.cwd] : candidateFolders(input, deps.cwd, deps.win);
  const tool = record(input)["tool_name"];
  if (!failure && !(typeof tool === "string" && SHELL_TOOLS.has(tool)) && !folders.some(hasBuildDir)) return silent;
  try {
    if (failure) throw failure;
    const { runGuard } = await deps.load();
    return { code: 0, stdout: runGuard(input, { home: deps.home, win: deps.win, now: deps.now }), stderr: "" };
  } catch (e) {
    return folders.some(buildInProgress) ? refused(e) : silent;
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
    load: () => import(pathToFileURL(join(dirname(entry), "guard-core.mjs")).href),
    home: homedir(),
    win: process.platform === "win32",
    now: /* @__PURE__ */ new Date()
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
