import * as fse from 'fs-extra';
import * as path from 'path';
import { PreflightPolicies, DEFAULT_POLICIES } from '../common/types';
import { policiesPath } from '../common/constants';

export class PolicyStorage {
  constructor(private readonly userDataPath: string) {}

  async get(): Promise<PreflightPolicies> {
    try {
      return await fse.readJSON(policiesPath(this.userDataPath));
    } catch (e: any) {
      if (e.code === 'ENOENT') return { ...DEFAULT_POLICIES };
      throw e;
    }
  }

  async set(policies: PreflightPolicies): Promise<void> {
    await fse.ensureDir(path.join(this.userDataPath, 'preflight'));
    await fse.outputJSON(policiesPath(this.userDataPath), policies);
  }
}
