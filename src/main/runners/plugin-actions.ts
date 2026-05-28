import { RunnerContext, RunnerResult } from '../../common/types';
import { ReactivationTracker } from '../ReactivationTracker';

type ActivateAction   = { type: 'activate_plugin'; plugin: string };
type DeactivateAction = { type: 'deactivate_plugin'; plugin: string; reactivateAfter?: boolean };

export async function runActivatePlugin(
  action: ActivateAction,
  ctx: RunnerContext,
): Promise<RunnerResult> {
  try {
    const output = await ctx.wpCli(ctx.siteId, ['plugin', 'activate', action.plugin]);
    return { success: true, output: output ?? undefined };
  } catch (e: any) {
    return { success: false, output: e.message };
  }
}

export async function runDeactivatePlugin(
  action: DeactivateAction,
  ctx: RunnerContext,
  tracker: ReactivationTracker,
): Promise<RunnerResult> {
  try {
    const output = await ctx.wpCli(ctx.siteId, ['plugin', 'deactivate', action.plugin]);
    if (action.reactivateAfter) {
      tracker.queue(ctx.siteId, action.plugin);
    }
    return { success: true, output: output ?? undefined };
  } catch (e: any) {
    return { success: false, output: e.message };
  }
}
