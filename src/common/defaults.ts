import { ActionType, FailurePolicy } from './types';

const DEFAULTS: Record<ActionType, FailurePolicy> = {
  activate_plugin:  'block',
  deactivate_plugin:'block',
  wp_cli:           'block',
  run_script:       'block',
  check_plugin:     'block',
  check_option:     'block',
  check_http:       'block',
  check_file:       'block',
  check_wp_cli:     'block',
  http_request:     'warn',
  notify:           'silent',
};

export function defaultFailurePolicy(type: ActionType): FailurePolicy {
  return DEFAULTS[type];
}
