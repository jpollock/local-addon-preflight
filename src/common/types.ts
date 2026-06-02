export type ActionType =
  | 'activate_plugin'
  | 'deactivate_plugin'
  | 'wp_cli'
  | 'run_script'
  | 'check_plugin'
  | 'check_option'
  | 'check_http'
  | 'check_file'
  | 'check_wp_cli'
  | 'notify'
  | 'http_request';

export type FailurePolicy = 'block' | 'warn' | 'silent';

export type Timing =
  | 'before_push'
  | 'after_push'
  | 'before_pull'
  | 'after_pull';

export type PreflightAction =
  | { type: 'activate_plugin'; plugin: string }
  | { type: 'deactivate_plugin'; plugin: string; reactivateAfter?: boolean }
  | { type: 'wp_cli'; command: string }
  | { type: 'run_script'; path: string; timeout?: number }
  | { type: 'check_plugin'; plugin: string; assert: 'active' | 'inactive' }
  | { type: 'check_option'; option: string; expected: string }
  | { type: 'check_http'; url: string; expectedStatus?: number }
  | { type: 'check_file'; path: string; assert: 'exists' | 'absent' }
  | { type: 'check_wp_cli'; command: string; expectedOutput?: string }
  | { type: 'notify'; destinationId: string; message?: string }
  | { type: 'http_request'; url: string; method: 'GET' | 'POST'; body?: string; headers?: Record<string, string> };

export type WpeEnvironment = 'production' | 'staging' | 'development';

// 'always'        → runs regardless of what's being pushed/pulled
// 'database-only' → only when includeSql is true (DB is included)
// 'files-only'    → only when includeSql is false (files only)
export type RuleScope = 'always' | 'database-only' | 'files-only';

export interface PreflightRule {
  id: string;
  siteId: string;
  timing: Timing;
  action: PreflightAction;
  failurePolicy: FailurePolicy;
  enabled: boolean;
  createdAt: number;
  label?: string;
  // Optional filters — undefined means "no restriction, always run"
  environments?: WpeEnvironment[];   // e.g. ['production'] — skip on staging/dev
  scope?: RuleScope;                 // e.g. 'database-only' — skip on files-only push
}

// Context passed into runHooks so rules can self-filter
export interface PushPullContext {
  environment?: WpeEnvironment;  // WPE environment being targeted
  includeSql?: boolean;          // whether the database is included
}

// Global push/pull policies — checked before any rules run.
// An empty array means "no restriction".
export interface PreflightPolicies {
  blockedPush: WpeEnvironment[];  // environments where push is always blocked
  blockedPull: WpeEnvironment[];  // environments where pull is always blocked
}

export const DEFAULT_POLICIES: PreflightPolicies = {
  blockedPush: [],
  blockedPull: [],
};

export type DestinationType = 'slack' | 'webhook';

export interface PreflightDestination {
  id: string;
  type: DestinationType;
  label: string;
  webhookUrl: string;  // HTTP endpoint — both Slack and generic webhooks use a URL
}

export type StepStatus = 'passed' | 'warned' | 'failed' | 'skipped';

export interface RunStep {
  ruleId: string;
  name: string;
  status: StepStatus;
  durationMs: number;
  output?: string;
}

export type RunOutcome = 'passed' | 'blocked' | 'warned';

export interface RunRecord {
  id: string;
  siteId: string;
  trigger: 'push' | 'pull' | 'dry_run';
  timing: 'before' | 'after';
  startedAt: number;
  durationMs: number;
  steps: RunStep[];
  outcome: RunOutcome;
}

export interface StepStartEvent { stepId: string; name: string; }
export interface StepDoneEvent  { stepId: string; durationMs: number; }
export interface StepWarnEvent  { stepId: string; message: string; }
export interface StepFailEvent  { stepId: string; message: string; }
export interface RunCompleteEvent { outcome: RunOutcome; durationMs: number; }

export interface RunnerResult {
  success: boolean;
  output?: string;
}

export interface RunnerContext {
  siteId: string;
  userDataPath: string;
  wpCli: (siteId: string, args: string[]) => Promise<string | null>;
}
