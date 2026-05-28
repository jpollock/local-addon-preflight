import { RunHistory } from '../../src/main/RunHistory';
import { RunRecord } from '../../src/common/types';

const USER_DATA = '/tmp/test';

const record: RunRecord = {
  id: 'run1',
  siteId: 's1',
  trigger: 'push',
  timing: 'before',
  startedAt: 1000,
  durationMs: 500,
  steps: [],
  outcome: 'passed',
};

describe('RunHistory', () => {
  let history: RunHistory;
  beforeEach(() => { history = new RunHistory(USER_DATA); });

  it('returns [] when no history', async () => {
    expect(await history.get('s1')).toEqual([]);
  });

  it('appends a record', async () => {
    await history.append('s1', record);
    const records = await history.get('s1');
    expect(records).toHaveLength(1);
    expect(records[0].id).toBe('run1');
  });

  it('caps at MAX_HISTORY_RECORDS (20)', async () => {
    const records = Array.from({ length: 25 }, (_, i) => ({ ...record, id: `r${i}` }));
    for (const r of records) await history.append('s1', r);
    const stored = await history.get('s1');
    expect(stored).toHaveLength(20);
    expect(stored[0].id).toBe('r24');
  });
});
