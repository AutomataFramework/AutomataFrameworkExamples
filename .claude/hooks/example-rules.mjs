#!/usr/bin/env node
// The example rules hook: the owner's rules for every example (folders, 2D and 3D names, full words, our stack, the
// page file, private names), from `scripts/example-rules.ts`, which CI also runs on every example
// (`tests/examples/rules.test.ts`).
// - PreToolUse on Write, Edit and MultiEdit: works out the file as it will be once written and judges it, so a broken
//   rule never lands. Private names are judged on any file of the repo, the rest on files under `examples/`.
// - Stop: judges every example, which catches what a shell command changed.
// Its mode is `exampleRules` in rules.json (off, observe, enforce). In observe it refuses nothing and the rule hooks'
// next PostToolUse shows what it would have refused. A hook that cannot judge refuses (fails closed), whatever the mode.
import { appendFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { isAbsolute, join, relative, resolve } from 'node:path';

const git = (cwd, ...args) => { try { return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; } };
const readText = (path) => { try { return readFileSync(path, 'utf8'); } catch { return null; } };

/** The file as the tool will leave it, or null when the tool will fail by itself (its old text is not there). */
export function afterEdit(tool, input, current) {
  if (tool === 'Write') return input.content ?? '';
  const edits = tool === 'MultiEdit' ? input.edits ?? [] : [input];
  let text = current ?? '';
  for (const edit of edits) {
    const from = edit.old_string ?? '';
    if (from === '') { if (text !== '') return null; text = edit.new_string ?? ''; continue; }
    if (!text.includes(from)) return null;
    text = edit.replace_all ? text.split(from).join(edit.new_string ?? '') : text.replace(from, () => edit.new_string ?? '');
  }
  return text;
}

/** What the hook says and how it ends, for one hook input. */
export async function judge(input) {
  const root = git(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd(), 'rev-parse', '--show-toplevel');
  if (!root) return { code: 0 };
  const cfg = JSON.parse(readText(join(root, '.claude/hooks/rules.json')) ?? '{}');
  const mode = cfg.exampleRules?.mode ?? 'enforce';
  if (mode === 'off') return { code: 0 };
  const gitDir = git(root, 'rev-parse', '--absolute-git-dir');
  const event = input.hook_event_name;
  const tool = input.tool_name;
  let problems = [];
  try {
    const rules = await import(join(root, 'scripts/example-rules.ts'));
    if (event === 'PreToolUse' && ['Write', 'Edit', 'MultiEdit'].includes(tool)) {
      const given = input.tool_input?.file_path;
      if (typeof given !== 'string' || given === '') return { code: 0 };
      const file = isAbsolute(given) ? given : resolve(input.cwd || root, given);
      const path = relative(root, file).replaceAll('\\', '/');
      if (path.startsWith('..') || isAbsolute(path)) return { code: 0 };
      const text = afterEdit(tool, input.tool_input ?? {}, readText(file));
      if (text === null) return { code: 0 };
      problems = [
        ...rules.privateNameProblems(path, text, rules.privateNames(gitDir)),
        ...(await rules.fileProblems(root, path, text, rules.frameworkAt(root))),
      ];
    } else if (event === 'Stop' && !input.stop_hook_active) {
      problems = await rules.sweep(root);
    } else return { code: 0 };
    if (!problems.length) return { code: 0 };
    const lines = problems.map((problem) => rules.describe(problem));
    if (mode === 'enforce') return { code: 2, stderr: `Refused by the example rules hook:\n- ${lines.join('\n- ')}\n` };
    if (gitDir) appendFileSync(join(gitDir, 'rules-observe.jsonl'), lines.map((line) => JSON.stringify(`exampleRules: ${line}`)).join('\n') + '\n');
    if (event === 'Stop') return { code: 0, stdout: JSON.stringify({ systemMessage: `Observe (not blocking yet). The example rules hook would have refused:\n- ${lines.join('\n- ')}` }) };
    return { code: 0 };
  } catch (error) {
    return { code: 2, stderr: `Refused by the example rules hook:\n- hookError: the example rules hook could not judge this (${error?.message ?? error}). If the framework is not installed, run pnpm install --frozen-lockfile; else report it; do not work around it.\n` };
  }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  let input;
  try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch {
    process.stderr.write('Refused by the example rules hook:\n- hookError: it could not read its input. Report it; do not work around it.\n');
    process.exit(2);
  }
  const result = await judge(input);
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  process.exit(result.code);
}
