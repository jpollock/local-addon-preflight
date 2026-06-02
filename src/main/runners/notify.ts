import { RunnerContext, RunnerResult, PreflightDestination } from '../../common/types';

type NotifyAction = { type: 'notify'; destinationId: string; message?: string };

export async function runNotify(
  action: NotifyAction,
  ctx: RunnerContext,
  destinations: PreflightDestination[],
): Promise<RunnerResult> {
  const dest = destinations.find(d => d.id === action.destinationId);
  if (!dest) {
    return { success: false, output: `Destination "${action.destinationId}" not found` };
  }

  if (!dest.webhookUrl) {
    return { success: false, output: `Destination "${dest.label}" has no webhook URL configured` };
  }

  const message = action.message ?? `Preflight check triggered for site ${ctx.siteId}`;

  // Slack expects { text } — generic webhooks get a richer payload that most
  // services (Zapier, Make, n8n, Discord, custom endpoints) can handle.
  const body = dest.type === 'slack'
    ? JSON.stringify({ text: message })
    : JSON.stringify({
        text: message,
        site: ctx.siteId,
        timestamp: new Date().toISOString(),
      });

  try {
    const res = await fetch(dest.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    return {
      success: res.ok,
      output: `${dest.type} (${dest.label}): HTTP ${res.status}`,
    };
  } catch (e: any) {
    return { success: false, output: `Request failed: ${e.message}` };
  }
}
