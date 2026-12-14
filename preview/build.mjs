// Builds languages/plantuml/tasks.json from the scripts of this folder.
//
// Zed runs each task as a single shell command, so every command is made of
// a line setting the task's format, common.sh, and the task's script.
//
//   node preview/build.mjs           Writes tasks.json.
//   node preview/build.mjs --check   Fails if tasks.json is not up to date.

import { readFileSync, writeFileSync } from 'node:fs';

const TASKS_FILE = new URL('../languages/plantuml/tasks.json', import.meta.url);

// The tag that runnables.scm gives to each `@start…` line: tasks with this
// tag are offered by the run button in the gutter.
const RUN_BUTTON_TAG = 'plantuml-preview';

// Zed lists the tasks in this order: the first one is the default.
const TASKS = [
  { label: 'PlantUML: Live Preview (PNG)', script: 'live-preview.sh', format: 'png', tags: [RUN_BUTTON_TAG] },
  { label: 'PlantUML: Preview (PNG)', script: 'preview.sh', format: 'png', tags: [RUN_BUTTON_TAG] },
  { label: 'PlantUML: Live Preview (SVG)', script: 'live-preview.sh', format: 'svg', tags: [RUN_BUTTON_TAG] },
  { label: 'PlantUML: Preview (SVG)', script: 'preview.sh', format: 'svg', tags: [RUN_BUTTON_TAG] },
  { label: 'PlantUML: Stop Live Preview', script: 'stop-live-preview.sh', tags: [] },
];

// The variables Zed fills in. Zed drops a task that uses another `ZED_` one.
const ZED_VARIABLES = ['ZED_FILE', 'ZED_STEM'];

const tasks = TASKS.map(({ label, script, format, tags }) => ({
  label,
  command: commandFor(script, format),
  save: 'current',
  // Show no terminal: the image is the result. A failed task keeps its
  // terminal tab, to show the error.
  reveal: 'never',
  hide: 'on_success',
  show_summary: false,
  show_command: false,
  allow_concurrent_runs: true,
  tags,
  shell: { with_arguments: { program: '/bin/sh', args: ['-c'] } },
}));

const json = JSON.stringify(tasks, null, 2) + '\n';

if (process.argv.includes('--check')) {
  if (readFileSync(TASKS_FILE, 'utf8') !== json) {
    console.error('tasks.json is out of date: run `node preview/build.mjs`.');
    process.exit(1);
  }
} else {
  writeFileSync(TASKS_FILE, json);
}

function commandFor(script, format) {
  const formatLine = format ? `preview_format=${format}\n\n` : '';
  const command = formatLine + read('common.sh') + '\n' + read(script);
  checkZedVariables(command, script);
  // Zed reads `$$` as an escaped `$`: double it to keep the shell's `$$`.
  return command.replaceAll('$$', () => '$$$$');
}

// Zed substitutes variables in the command before the shell runs it.
function checkZedVariables(command, script) {
  for (const [, name] of command.matchAll(/\$\{?(ZED_\w+)/g)) {
    if (!ZED_VARIABLES.includes(name)) {
      throw new Error(`${script}: Zed would drop the task, as it does not know $${name}.`);
    }
  }
  if (/\$\{\w+:-/.test(command)) {
    throw new Error(`${script}: Zed resolves \`\${name:-default}\` itself: use first_non_empty.`);
  }
}

function read(script) {
  return readFileSync(new URL(script, import.meta.url), 'utf8');
}
