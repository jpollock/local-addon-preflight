import * as React from 'react';
import { PreflightRule, FailurePolicy, WpeEnvironment } from '../../common/types';

const ENV_COLORS: Record<WpeEnvironment, string> = { production: '#e05252', staging: '#f5a623', development: '#5ba3f5' };
const SCOPE_LABEL: Record<string, string> = { 'database-only': 'db', 'files-only': 'files' };

interface Props {
  rule: PreflightRule;
  onToggle: (id: string, enabled: boolean) => void;
  onEdit: (rule: PreflightRule) => void;
  onDelete: (id: string) => void;
}

const TIMING_LABELS: Record<string, string> = {
  before_push: 'before push', after_push: 'after push',
  before_pull: 'before pull', after_pull: 'after pull',
};

const POLICY_COLORS: Record<FailurePolicy, string> = {
  block: '#e05252', warn: '#f5c842', silent: '#555',
};

function actionSummary(rule: PreflightRule): string {
  const a = rule.action;
  switch (a.type) {
    case 'activate_plugin':
    case 'deactivate_plugin': return a.plugin;
    case 'wp_cli':            return a.command;
    case 'run_script':        return a.path;
    case 'check_plugin':      return `${a.plugin} is ${a.assert}`;
    case 'check_option':      return `${a.option} = "${a.expected}"`;
    case 'check_http':        return a.url;
    case 'check_file':        return a.path;
    case 'check_wp_cli':      return a.command;
    case 'notify':            return a.destinationId;
    case 'http_request':      return `${a.method} ${a.url}`;
  }
}

export function RuleCard({ rule, onToggle, onEdit, onDelete }: Props): React.ReactElement {
  const label = rule.label || rule.action.type.replace(/_/g, ' ');

  return (
    <div style={{ border: '1px solid #383838', borderRadius: 7, marginBottom: 6, opacity: rule.enabled ? 1 : 0.45, transition: 'opacity 140ms' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '9px 13px', background: '#303030' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12.5, fontWeight: 500, color: '#efefef', marginBottom: 4 }}>{label}</div>
          <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' as const }}>
            <span style={{ padding: '2px 6px', borderRadius: 3, fontSize: 10, fontWeight: 700, background: 'rgba(245,166,35,0.14)', color: '#f5a623' }}>
              {TIMING_LABELS[rule.timing]}
            </span>
            <span style={{ padding: '2px 6px', borderRadius: 3, fontSize: 10, fontWeight: 700, background: 'rgba(255,255,255,0.06)', color: '#aaa' }}>
              {rule.action.type}
            </span>
            <span style={{ fontSize: 11, color: '#555', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>
              {actionSummary(rule)}
            </span>
            {/* Environment badges */}
            {rule.environments?.map(env => (
              <span key={env} style={{ padding: '1px 5px', borderRadius: 3, fontSize: 9, fontWeight: 700, background: `${ENV_COLORS[env]}22`, color: ENV_COLORS[env], letterSpacing: '0.03em' }}>
                {env}
              </span>
            ))}
            {/* Scope badge */}
            {rule.scope && rule.scope !== 'always' && (
              <span style={{ padding: '1px 5px', borderRadius: 3, fontSize: 9, fontWeight: 700, background: 'rgba(255,255,255,0.06)', color: '#666' }}>
                {SCOPE_LABEL[rule.scope] ?? rule.scope}
              </span>
            )}
          </div>
        </div>
        <span style={{ padding: '2px 7px', borderRadius: 3, fontSize: 10, fontWeight: 700, color: POLICY_COLORS[rule.failurePolicy], border: `1px solid ${POLICY_COLORS[rule.failurePolicy]}44`, letterSpacing: '0.04em' }}>
          {rule.failurePolicy.toUpperCase()}
        </span>
        <div
          onClick={() => onToggle(rule.id, !rule.enabled)}
          style={{ width: 30, height: 17, borderRadius: 9, background: rule.enabled ? '#51BB7B' : '#444', position: 'relative', cursor: 'pointer', transition: 'background 200ms', flexShrink: 0 }}
        >
          <div style={{ position: 'absolute', width: 11, height: 11, borderRadius: '50%', background: 'white', top: 3, left: rule.enabled ? 16 : 3, transition: 'left 200ms' }} />
        </div>
        <button
          onClick={() => onEdit(rule)}
          style={{ padding: '3px 10px', borderRadius: 4, border: '1px solid #383838', background: 'transparent', color: '#aaa', cursor: 'pointer', fontSize: 11 }}
        >
          Edit
        </button>
        <button
          onClick={() => onDelete(rule.id)}
          style={{ padding: '3px 8px', borderRadius: 4, border: '1px solid #4a2020', background: 'transparent', color: '#e05252', cursor: 'pointer', fontSize: 11 }}
          title="Delete rule"
        >
          ×
        </button>
      </div>
    </div>
  );
}
