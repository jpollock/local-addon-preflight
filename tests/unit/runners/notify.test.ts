import { runNotify } from '../../../src/main/runners/notify';
import { runHttpRequest } from '../../../src/main/runners/http-request';
import { RunnerContext, PreflightDestination } from '../../../src/common/types';

const mockFetch = jest.fn();
(global as any).fetch = mockFetch;

describe('notify runner', () => {
  const ctx: RunnerContext = { siteId: 's1', userDataPath: '/tmp', wpCli: jest.fn() };
  const slackDest: PreflightDestination = {
    id: 'd1', type: 'slack', label: 'Team', webhookUrl: 'https://hooks.slack.com/x',
  };

  beforeEach(() => {
    mockFetch.mockResolvedValue({ ok: true, status: 200 });
  });

  it('POSTs to slack webhook URL', async () => {
    const result = await runNotify(
      { type: 'notify', destinationId: 'd1', message: 'Deploy started' },
      ctx,
      [slackDest],
    );
    expect(mockFetch).toHaveBeenCalledWith(
      'https://hooks.slack.com/x',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(result.success).toBe(true);
  });

  it('returns failure when destination not found', async () => {
    const result = await runNotify({ type: 'notify', destinationId: 'missing' }, ctx, []);
    expect(result.success).toBe(false);
    expect(result.output).toContain('not found');
  });
});

describe('http-request runner', () => {
  const ctx: RunnerContext = { siteId: 's1', userDataPath: '/tmp', wpCli: jest.fn() };

  it('makes GET request and succeeds on 2xx', async () => {
    mockFetch.mockResolvedValue({ ok: true, status: 200, text: async () => 'ok' });
    const result = await runHttpRequest(
      { type: 'http_request', url: 'https://example.com', method: 'GET' },
      ctx,
    );
    expect(result.success).toBe(true);
  });

  it('fails on non-2xx', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 500, text: async () => 'error' });
    const result = await runHttpRequest(
      { type: 'http_request', url: 'https://example.com', method: 'POST', body: '{}' },
      ctx,
    );
    expect(result.success).toBe(false);
  });
});
