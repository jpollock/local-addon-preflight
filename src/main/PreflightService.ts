import { v4 as uuid } from 'uuid';
import {
  PreflightRule, PreflightDestination, RunRecord, RunStep,
  RunOutcome, StepStatus, Timing, PushPullContext, WpeEnvironment,
} from '../common/types';
import { IPC } from '../common/constants';
import { ReactivationTracker } from './ReactivationTracker';
import { runRule } from './runners/index';

type WpCliFn = (siteId: string, args: string[]) => Promise<string | null>;
type EmitFn = (channel: string, data: unknown) => void;

export class PreflightService {
  constructor(
    private readonly wpCli: WpCliFn,
    private readonly emit: EmitFn,
    private readonly userDataPath: string,
  ) {}

  async runHooks(
    timing: Timing,
    siteId: string,
    rules: PreflightRule[],
    destinations: PreflightDestination[],
    externalTracker?: ReactivationTracker,
    context?: PushPullContext,
  ): Promise<RunRecord> {
    const tracker = externalTracker ?? new ReactivationTracker(this.wpCli);
    const ctx = { siteId, userDataPath: this.userDataPath, wpCli: this.wpCli };
    const applicable = rules.filter(r =>
      r.timing === timing &&
      r.enabled &&
      matchesEnvironment(r, context?.environment) &&
      matchesScope(r, context?.includeSql),
    );

    const steps: RunStep[] = [];
    let blocked = false;
    let warned = false;
    const startedAt = Date.now();

    for (const rule of applicable) {
      const stepId = rule.id;
      const name = rule.label ?? `${rule.action.type} — ${this.actionSummary(rule)}`;

      if (blocked) {
        steps.push({ ruleId: rule.id, name, status: 'skipped', durationMs: 0 });
        continue;
      }

      this.emit(IPC.STEP_START, { stepId, name });
      const t0 = Date.now();

      const { success, output } = await runRule(rule, ctx, tracker, destinations);
      const durationMs = Date.now() - t0;
      let status: StepStatus;

      if (success) {
        status = 'passed';
        this.emit(IPC.STEP_DONE, { stepId, durationMs });
      } else if (rule.failurePolicy === 'block') {
        status = 'failed';
        blocked = true;
        this.emit(IPC.STEP_FAIL, { stepId, message: output ?? 'Failed' });
      } else if (rule.failurePolicy === 'warn') {
        status = 'warned';
        warned = true;
        this.emit(IPC.STEP_WARN, { stepId, message: output ?? 'Warning' });
      } else {
        // silent — don't expose failure in step record or outcome
        status = 'passed';
        this.emit(IPC.STEP_DONE, { stepId, durationMs });
      }

      steps.push({ ruleId: rule.id, name, status, durationMs, output });
    }

    // Only reactivate here if we own the tracker. When an externalTracker is passed
    // the caller fires reactivation after the full push/pull completes.
    if (!externalTracker) {
      await tracker.reactivateAll(siteId);
    }

    const outcome: RunOutcome = blocked ? 'blocked' : warned ? 'warned' : 'passed';
    const record: RunRecord = {
      id: uuid(),
      siteId,
      trigger: timing.includes('push') ? 'push' : 'pull',
      timing: timing.startsWith('before') ? 'before' : 'after',
      startedAt,
      durationMs: Date.now() - startedAt,
      steps,
      outcome,
    };

    this.emit(IPC.RUN_COMPLETE, { outcome, durationMs: record.durationMs });
    return record;
  }

  private actionSummary(rule: PreflightRule): string {
    const a = rule.action;
    switch (a.type) {
      case 'activate_plugin':
      case 'deactivate_plugin':   return a.plugin;
      case 'wp_cli':               return a.command;
      case 'run_script':           return a.path;
      case 'check_plugin':         return `${a.plugin} is ${a.assert}`;
      case 'check_option':         return `${a.option} = "${a.expected}"`;
      case 'check_http':           return a.url;
      case 'check_file':           return a.path;
      case 'check_wp_cli':         return a.command;
      case 'notify':               return a.destinationId;
      case 'http_request':         return `${a.method} ${a.url}`;
    }
  }
}

// ── Filter helpers ────────────────────────────────────────────────────────────

function matchesEnvironment(rule: PreflightRule, environment?: WpeEnvironment | string): boolean {
  if (!rule.environments || rule.environments.length === 0) return true; // no restriction
  if (!environment) return true; // unknown target → don't skip
  return rule.environments.includes(environment as WpeEnvironment);
}

function matchesScope(rule: PreflightRule, includeSql?: boolean): boolean {
  if (!rule.scope || rule.scope === 'always') return true;
  if (includeSql === undefined) return true; // unknown scope → don't skip
  if (rule.scope === 'database-only') return includeSql === true;
  if (rule.scope === 'files-only')    return includeSql === false;
  return true;
}
