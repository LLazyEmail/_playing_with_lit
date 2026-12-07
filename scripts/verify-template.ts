import '@lit-labs/ssr/lib/install-global-dom-shim.js';
import { spawn } from 'node:child_process';

import { parseRenderArgs } from './args.js';
import { getTarget } from './catalog.js';

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function runProcess(command: string, args: readonly string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${args.join(' ')} exited with code ${code ?? 'unknown'}.`));
      }
    });
  });
}

function runNpm(args: readonly string[]): Promise<void> {
  return runProcess(npmCommand, args);
}

async function main(): Promise<void> {
  const args = parseRenderArgs(process.argv.slice(2));
  const target = getTarget(args.template);
  const templatePath = `src/templates/${target.templateId}`;

  await runNpm(['run', 'lint']);
  await runNpm(['test', '--', templatePath, '--passWithNoTests']);
  await runProcess(process.execPath, ['dist/scripts/render.js', '--template', target.id]);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
