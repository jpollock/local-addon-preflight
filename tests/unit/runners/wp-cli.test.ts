import { runWpCli } from '../../../src/main/runners/wp-cli';
import { runScript } from '../../../src/main/runners/run-script';
import { RunnerContext } from '../../../src/common/types';

describe('wp-cli runner', () => {
  let wpCli: jest.Mock;
  let ctx: RunnerContext;

  beforeEach(() => {
    wpCli = jest.fn().mockResolvedValue('Cache cleared.');
    ctx = { siteId: 's1', userDataPath: '/tmp', wpCli };
  });

  it('passes command tokens to wpCli', async () => {
    const result = await runWpCli({ type: 'wp_cli', command: 'cache flush' }, ctx);
    expect(wpCli).toHaveBeenCalledWith('s1', ['cache', 'flush']);
    expect(result.success).toBe(true);
    expect(result.output).toBe('Cache cleared.');
  });

  it('returns failure on WP-CLI error', async () => {
    wpCli.mockRejectedValue(new Error('command not found'));
    const result = await runWpCli({ type: 'wp_cli', command: 'bad command' }, ctx);
    expect(result.success).toBe(false);
  });
});

describe('run-script runner', () => {
  it('returns success: false for non-existent script', async () => {
    const ctx: RunnerContext = { siteId: 's1', userDataPath: '/tmp', wpCli: jest.fn() };
    const result = await runScript({ type: 'run_script', path: '/no/such/script.sh', timeout: 5 }, ctx);
    expect(result.success).toBe(false);
  });
});
