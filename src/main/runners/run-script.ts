import { RunnerContext, RunnerResult } from '../../common/types';
import { spawn } from 'child_process';
import os from 'os';

type RunScriptAction = { type: 'run_script'; path: string; timeout?: number };

// Platform-appropriate shell. On Windows, run_script paths are expected to be
// .cmd/.bat files; on Unix they are .sh files executed via /bin/sh.
const SHELL = os.platform() === 'win32'
  ? { bin: 'cmd.exe', flag: '/c' }
  : { bin: '/bin/sh',  flag: '-c' };

export function runScript(action: RunScriptAction, _ctx: RunnerContext): Promise<RunnerResult> {
  return new Promise((resolve) => {
    const timeoutMs = (action.timeout ?? 30) * 1000;
    let output = '';

    // Pass the script path as the command argument to the shell.
    // Use Node's built-in spawn timeout to avoid a duplicate manual timer.
    const proc = spawn(SHELL.bin, [SHELL.flag, action.path], {
      timeout: timeoutMs,
      killSignal: 'SIGTERM',
    });

    proc.stdout?.on('data', (d: Buffer) => { output += d.toString(); });
    proc.stderr?.on('data', (d: Buffer) => { output += d.toString(); });

    proc.on('error', (err) => {
      resolve({ success: false, output: err.message });
    });

    proc.on('close', (code, signal) => {
      if (signal === 'SIGTERM') {
        resolve({ success: false, output: `Script timed out after ${action.timeout ?? 30}s` });
      } else {
        resolve({ success: code === 0, output });
      }
    });
  });
}
