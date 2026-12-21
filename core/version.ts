import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { currentHarness } from './harness.ts';

declare const __NEXUS_VERSION__: string | undefined;
declare const __NEXUS_PACKAGE__: string | undefined;

/** The version string baked into the bundle, or read from .claude-plugin/plugin.json when running from source. */
export function nexusVersion(): string {
  if (typeof __NEXUS_VERSION__ === 'string' && __NEXUS_VERSION__) return __NEXUS_VERSION__;
  try {
    const file = fileURLToPath(new URL('../.claude-plugin/plugin.json', import.meta.url));
    if (existsSync(file)) {
      const v = (JSON.parse(readFileSync(file, 'utf8')) as { version?: unknown }).version;
      if (typeof v === 'string' && v) return v;
    }
  } catch {
    // fallback below
  }
  return '0.0.0';
}

/** The package or harness tag baked into the bundle (`nexus-install`, `claude-code`, `codex`, `antigravity`). */
export function packageTag(): string {
  if (typeof __NEXUS_PACKAGE__ === 'string' && __NEXUS_PACKAGE__) return __NEXUS_PACKAGE__;
  return currentHarness();
}

/** True when running from the hookless `nexus-install` user installer bundle. */
export function isInstallPackage(): boolean {
  return packageTag() === 'nexus-install';
}

/** What `nexus --version` / `-v` prints. */
export function versionLine(): string {
  return `nexus ${nexusVersion()} (${packageTag()})`;
}
