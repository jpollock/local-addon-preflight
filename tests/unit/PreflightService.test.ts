import { PreflightService } from '../../src/main/PreflightService';
import { PreflightRule } from '../../src/common/types';

const baseRule = (overrides: Partial<PreflightRule> = {}): PreflightRule => ({
  id: 'r1',
  siteId: 's1',
  timing: 'before_push',
  action: { type: 'wp_cli', command: 'cache flush' },
  failurePolicy: 'block',
  enabled: true,
  createdAt: 1000,
  ...overrides,
});

describe('PreflightService', () => {
  let wpCli: jest.Mock;
  let emit: jest.Mock;
  let service: PreflightService;

  beforeEach(() => {
    wpCli = jest.fn().mockResolvedValue('Success');
    emit = jest.fn();
    service = new PreflightService(wpCli, emit, '/tmp');
  });

  it('runs enabled rules and emits step events', async () => {
    const rules = [baseRule()];
    const result = await service.runHooks('before_push', 's1', rules, []);
    expect(emit).toHaveBeenCalledWith(expect.stringContaining('start'), expect.any(Object));
    expect(emit).toHaveBeenCalledWith(expect.stringContaining('done'), expect.any(Object));
    expect(result.outcome).toBe('passed');
  });

  it('skips disabled rules', async () => {
    const rules = [baseRule({ enabled: false })];
    const result = await service.runHooks('before_push', 's1', rules, []);
    expect(wpCli).not.toHaveBeenCalled();
    expect(result.outcome).toBe('passed');
  });

  it('blocks on block-policy failure and skips remaining', async () => {
    wpCli.mockRejectedValue(new Error('Cache error'));
    const rules = [
      baseRule({ id: 'r1', failurePolicy: 'block' }),
      baseRule({ id: 'r2', action: { type: 'wp_cli', command: 'plugin activate x' } }),
    ];
    const result = await service.runHooks('before_push', 's1', rules, []);
    expect(result.outcome).toBe('blocked');
    expect(result.steps.find(s => s.ruleId === 'r2')?.status).toBe('skipped');
  });

  it('warns but continues on warn-policy failure', async () => {
    // First rule (http_request) will fail because fetch is not mocked to succeed
    // But since failurePolicy is warn, second rule (wp_cli) should still run
    const globalFetch = (global as any).fetch;
    (global as any).fetch = jest.fn().mockRejectedValue(new Error('fetch error'));

    const rules = [
      baseRule({ id: 'r1', failurePolicy: 'warn', action: { type: 'http_request', url: 'https://x.com', method: 'GET' } }),
      baseRule({ id: 'r2', failurePolicy: 'block' }),
    ];
    const result = await service.runHooks('before_push', 's1', rules, []);
    expect(result.outcome).toBe('warned');
    expect(result.steps.find(s => s.ruleId === 'r2')?.status).toBe('passed');

    (global as any).fetch = globalFetch;
  });
});
