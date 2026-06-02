import * as path from 'path';

export const IPC = {
  GET_RULES:           'preflight:getRules',
  SET_RULES:           'preflight:setRules',
  GET_INTEGRATIONS:    'preflight:getIntegrations',
  SET_INTEGRATIONS:    'preflight:setIntegrations',
  GET_HISTORY:         'preflight:getHistory',
  CONFIRM:             'preflight:confirm',
  CONFIRMED:           'preflight:confirmed',
  CANCELLED:           'preflight:cancelled',
  STEP_START:          'preflight:step:start',
  STEP_DONE:           'preflight:step:done',
  STEP_WARN:           'preflight:step:warn',
  STEP_FAIL:           'preflight:step:fail',
  RUN_COMPLETE:        'preflight:run:complete',
  // Emitted when a headless (MCP/CLI) push/pull is blocked by a preflight check.
  // Nexus AI or other addons can listen to surface this in their tool responses.
  HEADLESS_BLOCKED:    'preflight:headless:blocked',
  GET_POLICIES:        'preflight:getPolicies',
  SET_POLICIES:        'preflight:setPolicies',
  // Sent main→renderer when a push/pull is blocked by policy (not by a check failure).
  // Renderer shows a simple "blocked by policy" dialog — no confirm/cancel, just inform.
  POLICY_BLOCKED:      'preflight:policy:blocked',
} as const;

export function rulesPath(userDataPath: string, siteId: string): string {
  return path.join(userDataPath, 'preflight', `rules-${siteId}.json`);
}

export function integrationsPath(userDataPath: string): string {
  return path.join(userDataPath, 'preflight', 'integrations.json');
}

export function historyPath(userDataPath: string, siteId: string): string {
  return path.join(userDataPath, 'preflight', `history-${siteId}.json`);
}

export function policiesPath(userDataPath: string, siteId: string): string {
  return path.join(userDataPath, 'preflight', `policies-${siteId}.json`);
}

export const MAX_HISTORY_RECORDS = 20;
