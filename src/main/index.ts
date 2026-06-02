import * as path from 'path';
import { RuleStorage } from './RuleStorage';
import { RunHistory } from './RunHistory';
import { PolicyStorage } from './PolicyStorage';
import { PreflightService } from './PreflightService';
import { ReactivationTracker } from './ReactivationTracker';
import { registerIpcHandlers, requestConfirmation, emitToRenderer } from './ipc-handlers';
import { isHeadless } from './headless';
import { IPC } from '../common/constants';
import { WpeEnvironment } from '../common/types';

export function main(context: any): void {
  const LocalMain = require('@getflywheel/local/main');
  const serviceContainer = LocalMain.getServiceContainer().cradle;
  const userDataPath: string = (process as any).electronPaths?.userDataPath
    ?? path.join(require('os').homedir(), 'Library', 'Application Support', 'Local');

  const storage = new RuleStorage(userDataPath);
  const history = new RunHistory(userDataPath);
  const policies = new PolicyStorage(userDataPath);
  registerIpcHandlers(storage, history, policies);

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
    const { localSiteId, environment, includeSql } = args;

    // ── Policy gate (before rules, before confirmation) ───────────────
    const pol = await policies.get(localSiteId);
    if (environment && pol.blockedPush.includes(environment as WpeEnvironment)) {
      const msg = `Push to ${environment} is blocked by Preflight policy.`;
      emitToRenderer(IPC.POLICY_BLOCKED, { operation: 'push', environment, message: msg });
      throw new Error(msg);
    }

    const rules = await storage.getRules(localSiteId);
    const destinations = await storage.getIntegrations();
    const headless = isHeadless();
    const context = { environment, includeSql };

    const pushTracker = new ReactivationTracker(wpCli);

    // Filter before-push rules respecting env + scope — these are what we show in the modal
    const beforeRules = rules.filter((r: any) =>
      r.timing === 'before_push' && r.enabled
    );
    if (beforeRules.length > 0) {
      if (headless) {
        const record = await service.runHooks('before_push', localSiteId, rules, destinations, pushTracker, context);
        await history.append(localSiteId, record);
        if (record.outcome === 'blocked') {
          await pushTracker.reactivateAll(localSiteId);
          emitToRenderer(IPC.HEADLESS_BLOCKED, { operation: 'push', siteId: localSiteId, record });
          throw new Error(`Preflight blocked push for site ${localSiteId}: ${record.steps.find(s => s.status === 'failed')?.output ?? 'check failed'}`);
        }
      } else {
        const confirmed = await requestConfirmation(beforeRules, 'push', context);
        if (!confirmed) return;

        const record = await service.runHooks('before_push', localSiteId, rules, destinations, pushTracker, context);
        await history.append(localSiteId, record);
        if (record.outcome === 'blocked') {
          await pushTracker.reactivateAll(localSiteId);
          return;
        }
      }
    }

    try {
      await originalPush(args);
    } finally {
      await pushTracker.reactivateAll(localSiteId);
    }

    const afterRules = rules.filter((r: any) => r.timing === 'after_push' && r.enabled);
    if (afterRules.length > 0) {
      const record = await service.runHooks('after_push', localSiteId, rules, destinations, undefined, context);
      await history.append(localSiteId, record);
    }
  };

  // ── Wrap WPEPullService.pull ──────────────────────────────────────────
  const wpePull = serviceContainer.wpePull;
  const originalPull = wpePull.pull.bind(wpePull);

  wpePull.pull = async (args: any) => {
    const { localSiteId, environment, includeSql } = args;

    // ── Policy gate ────────────────────────────────────────────────────
    const pol = await policies.get(localSiteId);
    if (environment && pol.blockedPull.includes(environment as WpeEnvironment)) {
      const msg = `Pull from ${environment} is blocked by Preflight policy.`;
      emitToRenderer(IPC.POLICY_BLOCKED, { operation: 'pull', environment, message: msg });
      throw new Error(msg);
    }

    const rules = await storage.getRules(localSiteId);
    const destinations = await storage.getIntegrations();
    const headless = isHeadless();
    const context = { environment, includeSql };

    const pullTracker = new ReactivationTracker(wpCli);

    const beforeRules = rules.filter((r: any) => r.timing === 'before_pull' && r.enabled);
    if (beforeRules.length > 0) {
      if (headless) {
        const record = await service.runHooks('before_pull', localSiteId, rules, destinations, pullTracker, context);
        await history.append(localSiteId, record);
        if (record.outcome === 'blocked') {
          await pullTracker.reactivateAll(localSiteId);
          emitToRenderer(IPC.HEADLESS_BLOCKED, { operation: 'pull', siteId: localSiteId, record });
          throw new Error(`Preflight blocked pull for site ${localSiteId}: ${record.steps.find(s => s.status === 'failed')?.output ?? 'check failed'}`);
        }
      } else {
        const confirmed = await requestConfirmation(beforeRules, 'pull', context);
        if (!confirmed) return;

        const record = await service.runHooks('before_pull', localSiteId, rules, destinations, pullTracker, context);
        await history.append(localSiteId, record);
        if (record.outcome === 'blocked') {
          await pullTracker.reactivateAll(localSiteId);
          return;
        }
      }
    }

    try {
      await originalPull(args);
    } finally {
      await pullTracker.reactivateAll(localSiteId);
    }

    const afterRules = rules.filter((r: any) => r.timing === 'after_pull' && r.enabled);
    if (afterRules.length > 0) {
      const record = await service.runHooks('after_pull', localSiteId, rules, destinations, undefined, context);
      await history.append(localSiteId, record);
    }
  };
}
