import type { GateAnswers, GateRequest } from './types.ts';

/** Problems with answers that the schema can't see: they must fit their gate. */
export function checkAnswers(request: GateRequest, answers: GateAnswers): string[] {
  const out: string[] = [];
  if (answers.gate !== request.name) out.push(`answers are for gate "${answers.gate}", not "${request.name}"`);
  const isMarked = request.type === 'mark-list' || request.type === 'review' || request.type === 'maintain';
  if (answers.notes && Object.keys(answers.notes).length) {
    if (!isMarked) out.push('row notes are only for mark-list, review and maintain gates');
    else {
      const rows = (request.items ?? []).map((i) => i.name);
      const unknown = Object.keys(answers.notes).filter((n) => !rows.includes(n));
      if (unknown.length) out.push(`notes for rows that are not in the gate: ${unknown.join(', ')}`);
    }
  }
  if (request.type !== 'concept-pick' && (answers.choices !== undefined || answers.none !== undefined)) {
    out.push('choices and none are only for concept-pick gates');
  }
  if (answers.pins !== undefined) {
    if (request.type !== 'concept-pick') {
      out.push('pins are only for concept-pick gates');
    } else if (answers.pins.length > 0) {
      const pages = new Set((request.options ?? []).map((o) => o.page));
      const unknown = [...new Set(answers.pins.map((p) => p.page).filter((page) => !pages.has(page)))];
      if (unknown.length) out.push(`pins reference pages that are not in the gate: ${unknown.join(', ')}`);
    }
  }
  if (isMarked) {
    const marks = answers.marks;
    if (!marks) return [...out, `a ${request.type} gate needs marks`];
    const names = (request.items ?? []).map((i) => i.name);
    const missing = names.filter((n) => !Object.hasOwn(marks, n));
    const unknown = Object.keys(marks).filter((n) => !names.includes(n));
    if (missing.length) out.push(`every row must be marked; missing: ${missing.join(', ')}`);
    if (unknown.length) out.push(`marks for items that are not in the gate: ${unknown.join(', ')}`);
  } else if (request.type === 'concept-pick') {
    const names = (request.options ?? []).map((o) => o.name);
    const given = [answers.choice !== undefined, answers.choices !== undefined, answers.none === true].filter(Boolean).length;
    if (given !== 1) out.push('a concept-pick gate needs exactly one of a choice, choices to combine, or none');
    else if (answers.choice !== undefined && !names.includes(answers.choice)) out.push(`"${answers.choice}" is not one of the options`);
    else if (answers.choices) {
      const unknown = answers.choices.filter((c) => !names.includes(c));
      if (unknown.length) out.push(`not options in this gate: ${unknown.join(', ')}`);
    } else if (answers.none && !answers.note?.trim()) out.push('"none of these" needs a note saying what was missing');
  } else if (!answers.decision) {
    out.push('an approve gate needs a decision');
  }
  return out;
}
