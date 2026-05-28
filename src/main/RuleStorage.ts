import * as fse from 'fs-extra';
import * as path from 'path';
import { PreflightRule, PreflightDestination } from '../common/types';
import { rulesPath, integrationsPath } from '../common/constants';

export class RuleStorage {
  constructor(private readonly userDataPath: string) {}

  async getRules(siteId: string): Promise<PreflightRule[]> {
    try {
      return await fse.readJSON(rulesPath(this.userDataPath, siteId));
    } catch (e: any) {
      if (e.code === 'ENOENT') return [];
      throw e;
    }
  }

  async setRules(siteId: string, rules: PreflightRule[]): Promise<void> {
    await fse.ensureDir(path.join(this.userDataPath, 'preflight'));
    await fse.outputJSON(rulesPath(this.userDataPath, siteId), rules);
  }

  async getIntegrations(): Promise<PreflightDestination[]> {
    try {
      return await fse.readJSON(integrationsPath(this.userDataPath));
    } catch (e: any) {
      if (e.code === 'ENOENT') return [];
      throw e;
    }
  }

  async setIntegrations(destinations: PreflightDestination[]): Promise<void> {
    await fse.ensureDir(path.join(this.userDataPath, 'preflight'));
    await fse.outputJSON(integrationsPath(this.userDataPath), destinations);
  }
}
