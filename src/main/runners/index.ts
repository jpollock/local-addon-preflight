import { PreflightRule, RunnerContext, RunnerResult, PreflightDestination } from '../../common/types';
import { ReactivationTracker } from '../ReactivationTracker';
import { runActivatePlugin, runDeactivatePlugin } from './plugin-actions';
import { runWpCli } from './wp-cli';
import { runScript } from './run-script';
import { runCheck } from './checks';
import { runNotify } from './notify';
import { runHttpRequest } from './http-request';

export async function runRule(
  rule: PreflightRule,
  ctx: RunnerContext,
  tracker: ReactivationTracker,
  destinations: PreflightDestination[],
): Promise<RunnerResult> {
  const { action } = rule;

  switch (action.type) {
    case 'activate_plugin':   return runActivatePlugin(action, ctx);
    case 'deactivate_plugin': return runDeactivatePlugin(action, ctx, tracker);
    case 'wp_cli':            return runWpCli(action, ctx);
    case 'run_script':        return runScript(action, ctx);
    case 'check_plugin':
    case 'check_option':
    case 'check_http':
    case 'check_file':
    case 'check_wp_cli':      return runCheck(action, ctx);
    case 'notify':            return runNotify(action, ctx, destinations);
    case 'http_request':      return runHttpRequest(action, ctx);
    default:
      return { success: false, output: `Unknown action type: ${(action as any).type}` };
  }
}
