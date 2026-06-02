import { ipcMain, BrowserWindow } from 'electron';
import { IPC } from '../common/constants';
import { RuleStorage } from './RuleStorage';
import { RunHistory } from './RunHistory';
import { PolicyStorage } from './PolicyStorage';
import { PreflightRule, PreflightDestination, PushPullContext, PreflightPolicies } from '../common/types';

// Confirmation state keyed by correlation ID — supports concurrent push/pull attempts
// without orphaning Promises. Each requestConfirmation call gets a unique ID; the
// renderer echoes it back so only the matching Promise is resolved.
const pendingConfirms = new Map<string, { resolve: (v: boolean) => void }>();

export function registerIpcHandlers(
  storage: RuleStorage,
  history: RunHistory,
  policyStorage: PolicyStorage,
): void {

  ipcMain.handle(IPC.GET_RULES, async (_event: any, siteId: string) =>
    storage.getRules(siteId));

  ipcMain.handle(IPC.SET_RULES, async (_event: any, siteId: string, rules: PreflightRule[]) =>
    storage.setRules(siteId, rules));

  ipcMain.handle(IPC.GET_INTEGRATIONS, async (_event: any) =>
    storage.getIntegrations());

  ipcMain.handle(IPC.SET_INTEGRATIONS, async (_event: any, destinations: PreflightDestination[]) =>
    storage.setIntegrations(destinations));

  ipcMain.handle(IPC.GET_HISTORY, async (_event: any, siteId: string) =>
    history.get(siteId));

  ipcMain.handle(IPC.GET_POLICIES, async (_event: any, siteId: string) =>
    policyStorage.get(siteId));

  ipcMain.handle(IPC.SET_POLICIES, async (_event: any, siteId: string, policies: PreflightPolicies) =>
    policyStorage.set(siteId, policies));

  // Renderer confirms — resolve the matching pending promise
  ipcMain.on(IPC.CONFIRMED, (_event: any, correlationId: string) => {
    pendingConfirms.get(correlationId)?.resolve(true);
    pendingConfirms.delete(correlationId);
  });

  // Renderer cancels — resolve false, push/pull will be aborted
  ipcMain.on(IPC.CANCELLED, (_event: any, correlationId: string) => {
    pendingConfirms.get(correlationId)?.resolve(false);
    pendingConfirms.delete(correlationId);
  });

  // Dry run — runs all rules for a site across all timings without triggering push/pull
  ipcMain.handle('preflight:dryRun', async (_, siteId: string) => {
    const { PreflightService } = require('./PreflightService');
    const userDataPath = (process as any).electronPaths?.userDataPath ?? '';
    const sc = require('@getflywheel/local/main').getServiceContainer().cradle;
    const wpCli = async (id: string, args: string[]) => {
      const site = sc.siteData.getSite(id);
      if (!site) throw new Error(`Site ${id} not found`);
      return sc.wpCli.run(site, args);
    };
    const service = new PreflightService(wpCli, emitToRenderer, userDataPath);
    const rules = await storage.getRules(siteId);
    const destinations = await storage.getIntegrations();
    for (const timing of ['before_push', 'after_push', 'before_pull', 'after_pull'] as const) {
      // Skip empty timing buckets — they'd emit RUN_COMPLETE('passed') and overwrite
      // a previous warned/blocked outcome in the progress modal.
      const hasRules = rules.some((r: any) => r.timing === timing && r.enabled);
      if (!hasRules) continue;
      const record = await service.runHooks(timing, siteId, rules, destinations);
      if (record.outcome === 'blocked') break;
    }
  });
}

// Called by the wrapped push/pull before running hooks.
// Sends the summary to the renderer and waits for user confirmation.
export async function requestConfirmation(
  rules: PreflightRule[],
  trigger: 'push' | 'pull',
  context?: PushPullContext,
): Promise<boolean> {
  const win = BrowserWindow.getAllWindows().find(w => !w.isDestroyed());
  if (!win) return true; // no window — run without confirmation

  const correlationId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return new Promise<boolean>((resolve) => {
    pendingConfirms.set(correlationId, { resolve });
    win.webContents.send(IPC.CONFIRM, { rules, trigger, correlationId, context });
  });
}

// Emit a step event to the renderer
export function emitToRenderer(channel: string, data: unknown): void {
  const win = BrowserWindow.getAllWindows().find(w => !w.isDestroyed());
  win?.webContents.send(channel, data);
}
