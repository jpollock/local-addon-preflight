import { RuleStorage } from '../../src/main/RuleStorage';
import { PreflightRule, PreflightDestination } from '../../src/common/types';

const USER_DATA = '/tmp/test';

const rule: PreflightRule = {
  id: 'r1',
  siteId: 's1',
  timing: 'before_push',
  action: { type: 'wp_cli', command: 'cache flush' },
  failurePolicy: 'block',
  enabled: true,
  createdAt: 1000,
};

describe('RuleStorage', () => {
  let storage: RuleStorage;
  beforeEach(() => { storage = new RuleStorage(USER_DATA); });

  it('returns [] when no rules file exists', async () => {
    expect(await storage.getRules('s1')).toEqual([]);
  });

  it('round-trips rules', async () => {
    await storage.setRules('s1', [rule]);
    expect(await storage.getRules('s1')).toEqual([rule]);
  });

  it('returns [] integrations when no file', async () => {
    expect(await storage.getIntegrations()).toEqual([]);
  });

  it('round-trips integrations', async () => {
    const dest: PreflightDestination = { id: 'd1', type: 'slack', label: 'Dev', webhookUrl: 'https://hooks.slack.com/x' };
    await storage.setIntegrations([dest]);
    expect(await storage.getIntegrations()).toEqual([dest]);
  });
});
