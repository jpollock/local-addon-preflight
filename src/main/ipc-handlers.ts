import { ipcMain, BrowserWindow } from 'electron';
import { IPC } from '../common/constants';
import { RuleStorage } from './RuleStorage';
import { RunHistory } from './RunHistory';
import { PreflightRule, PreflightDestination } from '../common/types';

// Confirmation state — one pending per push/pull at a time
let pendingConfirm: { resolve: (v: boolean) => void } | null = null;

export function registerIpcHandlers(
  storage: RuleStorage,
  history: RunHistory,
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

  // Renderer confirms — resolve the pending promise so the push/pull proceeds
  ipcMain.on(IPC.CONFIRMED, () => {
    pendingConfirm?.resolve(true);
    pendingConfirm = null;
  });

  // Renderer cancels — resolve false, push/pull will be aborted
  ipcMain.on(IPC.CANCELLED, () => {
    pendingConfirm?.resolve(false);
    pendingConfirm = null;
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
      await service.runHooks(timing, siteId, rules, destinations);
    }
  });
}

// Called by the wrapped push/pull before running hooks.
// Sends the summary to the renderer and waits for user confirmation.
export async function requestConfirmation(
  rules: PreflightRule[],
  trigger: 'push' | 'pull',
): Promise<boolean> {
  const win = BrowserWindow.getAllWindows().find(w => !w.isDestroyed());
  if (!win) return true; // no window — run without confirmation

  return new Promise<boolean>((resolve) => {
    pendingConfirm = { resolve };
    win.webContents.send(IPC.CONFIRM, { rules, trigger });
  });
}

// Emit a step event to the renderer
export function emitToRenderer(channel: string, data: unknown): void {
  const win = BrowserWindow.getAllWindows().find(w => !w.isDestroyed());
  win?.webContents.send(channel, data);
}
