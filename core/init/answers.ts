import { readFileSync } from 'node:fs';
import { NexusError } from '../errors.ts';
import type { Harness } from '../harness.ts';
import { validate } from '../schemas.ts';

export type LicenseKind = 'FSL-1.1-ALv2' | 'MIT' | 'Apache-2.0' | 'proprietary';

export interface InitModules {
  obsidianPack?: boolean;
  pythonUv?: boolean;
  nodePnpm?: boolean;
  githubCi?: boolean;
  license?: LicenseKind;
  hygiene?: boolean | { editorconfig?: boolean; preCommit?: boolean };
}

export interface InitAnswers {
  answers: 1;
  components: string[];
  tags: string[];
  seeding: { what: string; where: string }[];
  harnesses?: Harness[];
  modules?: InitModules;
}

export const EMPTY_ANSWERS: InitAnswers = { answers: 1, components: [], tags: [], seeding: [] };

export function parseAnswers(data: unknown): InitAnswers {
  const problems = validate('init-answers', data);
  if (problems.length) throw new NexusError(`The answers file is invalid: ${problems.join('; ')}`);
  const raw = data as Omit<InitAnswers, 'seeding'> & { seeding?: InitAnswers['seeding'] };
  return {
    answers: raw.answers,
    components: raw.components,
    tags: raw.tags,
    seeding: raw.seeding ?? [],
    ...(raw.harnesses !== undefined ? { harnesses: raw.harnesses } : {}),
    ...(raw.modules !== undefined ? { modules: raw.modules } : {}),
  };
}

export function readAnswers(file: string): InitAnswers {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
  } catch (e) {
    throw new NexusError(`Could not read the answers file ${file}: ${(e as Error).message}`);
  }
  return parseAnswers(data);
}

/** The answers as init writes them to .nexus/init-answers.json. */
export function answersText(a: InitAnswers): string {
  const out: Record<string, unknown> = { answers: a.answers, components: a.components, tags: a.tags, seeding: a.seeding };
  if (a.harnesses !== undefined) out['harnesses'] = a.harnesses;
  if (a.modules !== undefined) out['modules'] = a.modules;
  return `${JSON.stringify(out, null, 2)}\n`;
}
