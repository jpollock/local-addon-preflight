import * as fse from 'fs-extra';
import { RunnerContext, RunnerResult, PreflightAction } from '../../common/types';

type CheckAction =
  | { type: 'check_plugin'; plugin: string; assert: 'active' | 'inactive' }
  | { type: 'check_option'; option: string; expected: string }
  | { type: 'check_http'; url: string; expectedStatus?: number }
  | { type: 'check_file'; path: string; assert: 'exists' | 'absent' }
  | { type: 'check_wp_cli'; command: string; expectedOutput?: string };

export async function runCheck(action: CheckAction, ctx: RunnerContext): Promise<RunnerResult> {
  switch (action.type) {
    case 'check_plugin': {
      try {
        const status = await ctx.wpCli(ctx.siteId, ['plugin', 'get', action.plugin, '--field=status']);
        const isActive = (status ?? '').trim() === 'active';
        const pass = action.assert === 'active' ? isActive : !isActive;
        return {
          success: pass,
          output: pass
            ? `Plugin ${action.plugin} is ${action.assert}`
            : `Plugin ${action.plugin} status is "${(status ?? '').trim()}", expected "${action.assert}"`,
        };
      } catch (e: any) {
        return { success: false, output: e.message };
      }
    }

    case 'check_option': {
      try {
        const val = (await ctx.wpCli(ctx.siteId, ['option', 'get', action.option]) ?? '').trim();
        const pass = val === action.expected;
        return {
          success: pass,
          output: pass
            ? `Option ${action.option} = "${val}"`
            : `Option ${action.option} is "${val}", expected "${action.expected}"`,
        };
      } catch (e: any) {
        return { success: false, output: e.message };
      }
    }

    case 'check_http': {
      const expectedStatus = action.expectedStatus ?? 200;
      try {
        const res = await fetch(action.url);
        const pass = res.status === expectedStatus;
        return {
          success: pass,
          output: `HTTP ${action.url} → ${res.status}${pass ? '' : ` (expected ${expectedStatus})`}`,
        };
      } catch (e: any) {
        return { success: false, output: `Request failed: ${e.message}` };
      }
    }

    case 'check_file': {
      const exists = await fse.pathExists(action.path);
      const pass = action.assert === 'exists' ? exists : !exists;
      return {
        success: pass,
        output: pass
          ? `File ${action.assert}: ${action.path}`
          : `File ${action.path} should be ${action.assert} but is ${exists ? 'present' : 'absent'}`,
      };
    }

    case 'check_wp_cli': {
      try {
        const args = action.command.trim().split(/\s+/);
        const output = (await ctx.wpCli(ctx.siteId, args) ?? '').trim();
        const pass = action.expectedOutput ? output.includes(action.expectedOutput) : true;
        return {
          success: pass,
          output: pass
            ? output
            : `Expected output to contain "${action.expectedOutput}", got: "${output}"`,
        };
      } catch (e: any) {
        return { success: false, output: e.message };
      }
    }
  }
}
