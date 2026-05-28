import { runCheck } from '../../../src/main/runners/checks';
import { RunnerContext } from '../../../src/common/types';

describe('check runners', () => {
  let wpCli: jest.Mock;
  let ctx: RunnerContext;

  beforeEach(() => {
    wpCli = jest.fn();
    ctx = { siteId: 's1', userDataPath: '/tmp', wpCli };
  });

  describe('check_plugin', () => {
    it('passes when plugin is active and assert=active', async () => {
      wpCli.mockResolvedValue('active');
      const r = await runCheck({ type: 'check_plugin', plugin: 'akismet', assert: 'active' }, ctx);
      expect(r.success).toBe(true);
    });

    it('fails when plugin is active but assert=inactive', async () => {
      wpCli.mockResolvedValue('active');
      const r = await runCheck({ type: 'check_plugin', plugin: 'debug-bar', assert: 'inactive' }, ctx);
      expect(r.success).toBe(false);
    });
  });

  describe('check_option', () => {
    it('passes when option value matches expected', async () => {
      wpCli.mockResolvedValue('0');
      const r = await runCheck({ type: 'check_option', option: 'wp_debug', expected: '0' }, ctx);
      expect(wpCli).toHaveBeenCalledWith('s1', ['option', 'get', 'wp_debug']);
      expect(r.success).toBe(true);
    });

    it('fails when option value does not match', async () => {
      wpCli.mockResolvedValue('1');
      const r = await runCheck({ type: 'check_option', option: 'wp_debug', expected: '0' }, ctx);
      expect(r.success).toBe(false);
    });
  });

  describe('check_wp_cli', () => {
    it('passes when output contains expectedOutput', async () => {
      wpCli.mockResolvedValue('Success: Cache cleared.');
      const r = await runCheck({ type: 'check_wp_cli', command: 'cache flush', expectedOutput: 'Success' }, ctx);
      expect(r.success).toBe(true);
    });

    it('passes with no expectedOutput (exit 0 is enough)', async () => {
      wpCli.mockResolvedValue('anything');
      const r = await runCheck({ type: 'check_wp_cli', command: 'cache flush' }, ctx);
      expect(r.success).toBe(true);
    });

    it('fails when WP-CLI throws', async () => {
      wpCli.mockRejectedValue(new Error('Error: command failed'));
      const r = await runCheck({ type: 'check_wp_cli', command: 'bad cmd' }, ctx);
      expect(r.success).toBe(false);
    });
  });
});
