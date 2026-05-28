import { RunnerContext, RunnerResult } from '../../common/types';
import { spawn } from 'child_process';

type RunScriptAction = { type: 'run_script'; path: string; timeout?: number };

export function runScript(action: RunScriptAction, _ctx: RunnerContext): Promise<RunnerResult> {
  return new Promise((resolve) => {
    const timeoutMs = (action.timeout ?? 30) * 1000;
    let output = '';
    let timedOut = false;

    const proc = spawn('/bin/sh', [action.path], { timeout: timeoutMs });

    const timer = setTimeout(() => {
      timedOut = true;
      proc.kill('SIGTERM');
    }, timeoutMs);

    proc.stdout?.on('data', (d: Buffer) => { output += d.toString(); });
    proc.stderr?.on('data', (d: Buffer) => { output += d.toString(); });

    proc.on('error', (err) => {
      clearTimeout(timer);
      resolve({ success: false, output: err.message });
    });

    proc.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) {
        resolve({ success: false, output: `Script timed out after ${action.timeout ?? 30}s` });
      } else {
        resolve({ success: code === 0, output });
      }
    });
  });
}
