import { runActivatePlugin, runDeactivatePlugin } from '../../../src/main/runners/plugin-actions';
import { ReactivationTracker } from '../../../src/main/ReactivationTracker';
import { RunnerContext } from '../../../src/common/types';

describe('plugin-actions', () => {
  let wpCli: jest.Mock;
  let ctx: RunnerContext;
  let tracker: ReactivationTracker;

  beforeEach(() => {
    wpCli = jest.fn().mockResolvedValue('Success');
    ctx = { siteId: 's1', userDataPath: '/tmp', wpCli };
    tracker = new ReactivationTracker(wpCli);
  });

  describe('runActivatePlugin', () => {
    it('activates the plugin', async () => {
      const result = await runActivatePlugin({ type: 'activate_plugin', plugin: 'akismet' }, ctx);
      expect(wpCli).toHaveBeenCalledWith('s1', ['plugin', 'activate', 'akismet']);
      expect(result.success).toBe(true);
    });

    it('returns failure when WP-CLI throws', async () => {
      wpCli.mockRejectedValue(new Error('Not found'));
      const result = await runActivatePlugin({ type: 'activate_plugin', plugin: 'bad' }, ctx);
      expect(result.success).toBe(false);
    });
  });

  describe('runDeactivatePlugin', () => {
    it('deactivates plugin and queues reactivation when reactivateAfter=true', async () => {
      const action = { type: 'deactivate_plugin' as const, plugin: 'query-monitor', reactivateAfter: true };
      const result = await runDeactivatePlugin(action, ctx, tracker);
      expect(wpCli).toHaveBeenCalledWith('s1', ['plugin', 'deactivate', 'query-monitor']);
      expect(result.success).toBe(true);
      expect(tracker.pending('s1')).toContain('query-monitor');
    });

    it('does not queue reactivation when reactivateAfter is falsy', async () => {
      const action = { type: 'deactivate_plugin' as const, plugin: 'debug-bar' };
      await runDeactivatePlugin(action, ctx, tracker);
      expect(tracker.pending('s1')).toEqual([]);
    });
  });
});
