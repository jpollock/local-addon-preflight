import * as path from 'path';
import { RuleStorage } from './RuleStorage';
import { RunHistory } from './RunHistory';
import { PreflightService } from './PreflightService';
import { ReactivationTracker } from './ReactivationTracker';
import { registerIpcHandlers, requestConfirmation, emitToRenderer } from './ipc-handlers';

export function main(context: any): void {
  const LocalMain = require('@getflywheel/local/main');
  const serviceContainer = LocalMain.getServiceContainer().cradle;
  const userDataPath: string = (process as any).electronPaths?.userDataPath
    ?? path.join(require('os').homedir(), 'Library', 'Application Support', 'Local');

  const storage = new RuleStorage(userDataPath);
  const history = new RunHistory(userDataPath);
  registerIpcHandlers(storage, history);

  // Build a wpCli function using Local's WpCliService
  const wpCli = async (siteId: string, args: string[]): Promise<string | null> => {
    const site = serviceContainer.siteData.getSite(siteId);
    if (!site) throw new Error(`Site ${siteId} not found`);
    return serviceContainer.wpCli.run(site, args);
  };

  const service = new PreflightService(wpCli, emitToRenderer, userDataPath);

  // ── Wrap WPEPushService.push ──────────────────────────────────────────
  const wpePush = serviceContainer.wpePush;
  const originalPush = wpePush.push.bind(wpePush);

  wpePush.push = async (args: any) => {
    const { localSiteId } = args;
    const rules = await storage.getRules(localSiteId);
    const destinations = await storage.getIntegrations();

    // Tracker lives at push level so reactivation fires after the push, not before it.
    const pushTracker = new ReactivationTracker(wpCli);

    const beforeRules = rules.filter((r: any) => r.timing === 'before_push' && r.enabled);
    if (beforeRules.length > 0) {
      const confirmed = await requestConfirmation(beforeRules, 'push');
      if (!confirmed) return;

      const record = await service.runHooks('before_push', localSiteId, rules, destinations, pushTracker);
      await history.append(localSiteId, record);
      if (record.outcome === 'blocked') {
        await pushTracker.reactivateAll(localSiteId); // restore even on block
        return;
      }
    }

    try {
      await originalPush(args);
    } finally {
      // Reactivate even if the push throws — never leave plugins permanently deactivated.
      await pushTracker.reactivateAll(localSiteId);
    }

    const afterRules = rules.filter((r: any) => r.timing === 'after_push' && r.enabled);
    if (afterRules.length > 0) {
      const record = await service.runHooks('after_push', localSiteId, rules, destinations);
      await history.append(localSiteId, record);
    }
  };

  // ── Wrap WPEPullService.pull ──────────────────────────────────────────
  const wpePull = serviceContainer.wpePull;
  const originalPull = wpePull.pull.bind(wpePull);

  wpePull.pull = async (args: any) => {
    const { localSiteId } = args;
    const rules = await storage.getRules(localSiteId);
    const destinations = await storage.getIntegrations();

    const pullTracker = new ReactivationTracker(wpCli);

    const beforeRules = rules.filter((r: any) => r.timing === 'before_pull' && r.enabled);
    if (beforeRules.length > 0) {
      const confirmed = await requestConfirmation(beforeRules, 'pull');
      if (!confirmed) return;

      const record = await service.runHooks('before_pull', localSiteId, rules, destinations, pullTracker);
      await history.append(localSiteId, record);
      if (record.outcome === 'blocked') {
        await pullTracker.reactivateAll(localSiteId);
        return;
      }
    }

    try {
      await originalPull(args);
    } finally {
      await pullTracker.reactivateAll(localSiteId);
    }

    const afterRules = rules.filter((r: any) => r.timing === 'after_pull' && r.enabled);
    if (afterRules.length > 0) {
      const record = await service.runHooks('after_pull', localSiteId, rules, destinations);
      await history.append(localSiteId, record);
    }
  };
}
