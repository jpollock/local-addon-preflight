import { ReactivationTracker } from '../../src/main/ReactivationTracker';

describe('ReactivationTracker', () => {
  let tracker: ReactivationTracker;
  let wpCli: jest.Mock;

  beforeEach(() => {
    wpCli = jest.fn().mockResolvedValue('Success');
    tracker = new ReactivationTracker(wpCli);
  });

  it('tracks a plugin for reactivation', () => {
    tracker.queue('s1', 'query-monitor');
    expect(tracker.pending('s1')).toEqual(['query-monitor']);
  });

  it('reactivates all queued plugins and clears queue', async () => {
    tracker.queue('s1', 'query-monitor');
    tracker.queue('s1', 'debug-bar');
    await tracker.reactivateAll('s1');
    expect(wpCli).toHaveBeenCalledTimes(2);
    expect(wpCli).toHaveBeenCalledWith('s1', ['plugin', 'activate', 'query-monitor']);
    expect(wpCli).toHaveBeenCalledWith('s1', ['plugin', 'activate', 'debug-bar']);
    expect(tracker.pending('s1')).toEqual([]);
  });

  it('does nothing when queue is empty', async () => {
    await tracker.reactivateAll('s1');
    expect(wpCli).not.toHaveBeenCalled();
  });

  it('clears queue even if reactivation fails', async () => {
    wpCli.mockRejectedValueOnce(new Error('WP-CLI failed'));
    tracker.queue('s1', 'bad-plugin');
    await tracker.reactivateAll('s1');
    expect(tracker.pending('s1')).toEqual([]);
  });
});
