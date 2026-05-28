import { RunnerContext, RunnerResult } from '../../common/types';

type WpCliAction = { type: 'wp_cli'; command: string };

export async function runWpCli(action: WpCliAction, ctx: RunnerContext): Promise<RunnerResult> {
  try {
    const args = action.command.trim().split(/\s+/);
    const output = await ctx.wpCli(ctx.siteId, args);
    return { success: true, output: output ?? undefined };
  } catch (e: any) {
    return { success: false, output: e.message };
  }
}
