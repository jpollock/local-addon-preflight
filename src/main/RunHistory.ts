import * as fse from 'fs-extra';
import * as path from 'path';
import { RunRecord } from '../common/types';
import { historyPath, MAX_HISTORY_RECORDS } from '../common/constants';

export class RunHistory {
  constructor(private readonly userDataPath: string) {}

  async get(siteId: string): Promise<RunRecord[]> {
    try {
      return await fse.readJSON(historyPath(this.userDataPath, siteId));
    } catch (e: any) {
      if (e.code === 'ENOENT') return [];
      throw e;
    }
  }

  async append(siteId: string, record: RunRecord): Promise<void> {
    const existing = await this.get(siteId);
    const updated = [record, ...existing].slice(0, MAX_HISTORY_RECORDS);
    await fse.ensureDir(path.join(this.userDataPath, 'preflight'));
    await fse.outputJSON(historyPath(this.userDataPath, siteId), updated);
  }
}
