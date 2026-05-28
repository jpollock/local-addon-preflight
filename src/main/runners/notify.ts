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

  const text = action.message ?? `Preflight triggered for site ${ctx.siteId}`;

  try {
    if (dest.type === 'slack' && dest.webhookUrl) {
      const res = await fetch(dest.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      return { success: res.ok, output: `Slack: HTTP ${res.status}` };
    }

    if (dest.type === 'email' && dest.address) {
      const { execFile } = require('child_process');
      const msg = `To: ${dest.address}\nSubject: Preflight notification\n\n${text}\n`;
      await new Promise<void>((resolve, reject) => {
        const proc = execFile('sendmail', ['-t'], (err: Error | null) => {
          if (err) reject(err); else resolve();
        });
        proc.stdin?.write(msg);
        proc.stdin?.end();
      });
      return { success: true, output: `Email sent to ${dest.address}` };
    }

    return { success: false, output: `Unknown destination type: ${dest.type}` };
  } catch (e: any) {
    return { success: false, output: e.message };
  }
}
