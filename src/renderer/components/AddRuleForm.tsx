import * as React from 'react';
import { v4 as uuid } from 'uuid';
import { PreflightRule, PreflightAction, ActionType, FailurePolicy, Timing, WpeEnvironment, RuleScope } from '../../common/types';
import { defaultFailurePolicy } from '../../common/defaults';

const ALL_ENVIRONMENTS: WpeEnvironment[] = ['production', 'staging', 'development'];
const ENV_COLORS: Record<WpeEnvironment, string> = { production: '#e05252', staging: '#f5a623', development: '#5ba3f5' };

const SCOPE_OPTIONS: { value: RuleScope; label: string; hint: string }[] = [
  { value: 'always',        label: 'Always',              hint: 'Runs on every push/pull' },
  { value: 'database-only', label: 'Database pushes only', hint: 'Skips file-only operations' },
  { value: 'files-only',    label: 'File-only pushes',    hint: 'Skips when database is included' },
];

interface Props {
  siteId: string;
  existing?: PreflightRule;
  onSave: (rule: PreflightRule) => void;
  onCancel: () => void;
}

const ACTION_TYPES: ActionType[] = [
  'activate_plugin', 'deactivate_plugin', 'wp_cli', 'run_script',
  'check_plugin', 'check_option', 'check_http', 'check_file', 'check_wp_cli',
  'notify', 'http_request',
];

const TIMINGS: Timing[] = ['before_push', 'after_push', 'before_pull', 'after_pull'];

interface State {
  timing: Timing;
  actionType: ActionType;
  plugin: string;
  reactivateAfter: boolean;
  command: string;
  path: string;
  timeout: string;
  option: string;
  expected: string;
  url: string;
  expectedStatus: string;
  fileAssert: 'exists' | 'absent';
  pluginAssert: 'active' | 'inactive';
  expectedOutput: string;
  destinationId: string;
  message: string;
  method: 'GET' | 'POST';
  body: string;
  failurePolicy: FailurePolicy;
  label: string;
  environments: WpeEnvironment[];
  scope: RuleScope;
}

const buildAction = (s: State): PreflightAction => {
  switch (s.actionType) {
    case 'activate_plugin':   return { type: 'activate_plugin', plugin: s.plugin };
    case 'deactivate_plugin': return { type: 'deactivate_plugin', plugin: s.plugin, reactivateAfter: s.reactivateAfter };
    case 'wp_cli':            return { type: 'wp_cli', command: s.command };
    case 'run_script':        return { type: 'run_script', path: s.path, timeout: parseInt(s.timeout) || 30 };
    case 'check_plugin':      return { type: 'check_plugin', plugin: s.plugin, assert: s.pluginAssert };
    case 'check_option':      return { type: 'check_option', option: s.option, expected: s.expected };
    case 'check_http':        return { type: 'check_http', url: s.url, expectedStatus: parseInt(s.expectedStatus) || 200 };
    case 'check_file':        return { type: 'check_file', path: s.path, assert: s.fileAssert };
    case 'check_wp_cli':      return { type: 'check_wp_cli', command: s.command, expectedOutput: s.expectedOutput || undefined };
    case 'notify':            return { type: 'notify', destinationId: s.destinationId, message: s.message || undefined };
    case 'http_request':      return { type: 'http_request', url: s.url, method: s.method, body: s.body || undefined };
  }
};

const inputStyle = { width: '100%', padding: '6px 9px', background: '#1e1e1e', border: '1px solid #383838', borderRadius: 5, color: '#efefef', fontSize: 12 };
const labelStyle = { fontSize: 10, fontWeight: 600, color: '#666', textTransform: 'uppercase' as const, letterSpacing: '0.07em', marginBottom: 4 };

export class AddRuleForm extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    const r = props.existing;
    const actionType: ActionType = (r?.action.type ?? 'wp_cli') as ActionType;
    this.state = {
      timing: r?.timing ?? 'before_push',
      actionType,
      plugin: (r?.action as any)?.plugin ?? '',
      reactivateAfter: (r?.action as any)?.reactivateAfter ?? false,
      command: (r?.action as any)?.command ?? '',
      path: (r?.action as any)?.path ?? '',
      timeout: String((r?.action as any)?.timeout ?? 30),
      option: (r?.action as any)?.option ?? '',
      expected: (r?.action as any)?.expected ?? '',
      url: (r?.action as any)?.url ?? '',
      expectedStatus: String((r?.action as any)?.expectedStatus ?? 200),
      fileAssert: (r?.action as any)?.assert ?? 'exists',
      pluginAssert: (r?.action as any)?.assert ?? 'active',
      expectedOutput: (r?.action as any)?.expectedOutput ?? '',
      destinationId: (r?.action as any)?.destinationId ?? '',
      message: (r?.action as any)?.message ?? '',
      method: (r?.action as any)?.method ?? 'GET',
      body: (r?.action as any)?.body ?? '',
      failurePolicy: r?.failurePolicy ?? defaultFailurePolicy(actionType),
      label: r?.label ?? '',
      environments: r?.environments ?? [],
      scope: r?.scope ?? 'always',
    };
  }

  toggleEnvironment = (env: WpeEnvironment) => {
    this.setState(s => ({
      environments: s.environments.includes(env)
        ? s.environments.filter(e => e !== env)
        : [...s.environments, env],
    }));
  };

  set = (key: keyof State) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    this.setState({ [key]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value } as any);

  onActionTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const actionType = e.target.value as ActionType;
    this.setState({ actionType, failurePolicy: defaultFailurePolicy(actionType) });
  };

  save = () => {
    const { environments, scope } = this.state;
    const rule: PreflightRule = {
      id: this.props.existing?.id ?? uuid(),
      siteId: this.props.siteId,
      timing: this.state.timing,
      action: buildAction(this.state),
      failurePolicy: this.state.failurePolicy,
      enabled: this.props.existing?.enabled ?? true,
      createdAt: this.props.existing?.createdAt ?? Date.now(),
      label: this.state.label || undefined,
      environments: environments.length > 0 ? environments : undefined,
      scope: scope !== 'always' ? scope : undefined,
    };
    this.props.onSave(rule);
  };

  renderActionFields(): React.ReactNode {
    const s = this.state;
    const inp = (key: keyof State, placeholder = '') => (
      <input value={s[key] as string} onChange={this.set(key)} placeholder={placeholder} style={inputStyle} />
    );
    const sel = (key: keyof State, opts: string[]) => (
      <select value={s[key] as string} onChange={this.set(key)} style={inputStyle}>
        {opts.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    );

    switch (s.actionType) {
      case 'activate_plugin':
      case 'deactivate_plugin':
        return (
          <>
            <div style={{ marginBottom: 9 }}><div style={labelStyle}>Plugin slug</div>{inp('plugin', 'e.g. query-monitor')}</div>
            {s.actionType === 'deactivate_plugin' && (s.timing === 'before_push' || s.timing === 'before_pull') && (
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#aaa', cursor: 'pointer', marginBottom: 9 }}>
                <input type="checkbox" checked={s.reactivateAfter} onChange={this.set('reactivateAfter')} />
                <span>
                  Restore local env — reactivate this plugin after the {s.timing === 'before_push' ? 'push' : 'pull'} completes
                </span>
              </label>
            )}
          </>
        );
      case 'wp_cli':
        return <div style={{ marginBottom: 9 }}><div style={labelStyle}>Command (without wp)</div>{inp('command', 'cache flush')}</div>;
      case 'run_script':
        return (
          <div style={{ display: 'flex', gap: 9, marginBottom: 9 }}>
            <div style={{ flex: 1 }}><div style={labelStyle}>Script path</div>{inp('path', './scripts/deploy.sh')}</div>
            <div style={{ width: 80 }}><div style={labelStyle}>Timeout (s)</div>{inp('timeout', '30')}</div>
          </div>
        );
      case 'check_plugin':
        return (
          <div style={{ display: 'flex', gap: 9, marginBottom: 9 }}>
            <div style={{ flex: 1 }}><div style={labelStyle}>Plugin slug</div>{inp('plugin', 'debug-bar')}</div>
            <div style={{ width: 120 }}><div style={labelStyle}>Assert</div>{sel('pluginAssert', ['active', 'inactive'])}</div>
          </div>
        );
      case 'check_option':
        return (
          <div style={{ display: 'flex', gap: 9, marginBottom: 9 }}>
            <div style={{ flex: 1 }}><div style={labelStyle}>Option name</div>{inp('option', 'wp_debug')}</div>
            <div style={{ flex: 1 }}><div style={labelStyle}>Expected value</div>{inp('expected', '0')}</div>
          </div>
        );
      case 'check_http':
        return (
          <div style={{ display: 'flex', gap: 9, marginBottom: 9 }}>
            <div style={{ flex: 1 }}><div style={labelStyle}>URL</div>{inp('url', 'https://example.com')}</div>
            <div style={{ width: 100 }}><div style={labelStyle}>Expected status</div>{inp('expectedStatus', '200')}</div>
          </div>
        );
      case 'check_file':
        return (
          <div style={{ display: 'flex', gap: 9, marginBottom: 9 }}>
            <div style={{ flex: 1 }}><div style={labelStyle}>File path</div>{inp('path', './wp-content/some-file.php')}</div>
            <div style={{ width: 100 }}><div style={labelStyle}>Assert</div>{sel('fileAssert', ['exists', 'absent'])}</div>
          </div>
        );
      case 'check_wp_cli':
        return (
          <>
            <div style={{ marginBottom: 9 }}><div style={labelStyle}>Command</div>{inp('command', 'option get wp_debug')}</div>
            <div style={{ marginBottom: 9 }}><div style={labelStyle}>Expected output (optional)</div>{inp('expectedOutput', 'substring to match')}</div>
          </>
        );
      case 'notify':
        return (
          <div style={{ display: 'flex', gap: 9, marginBottom: 9 }}>
            <div style={{ flex: 1 }}><div style={labelStyle}>Destination ID</div>{inp('destinationId', 'destination-id')}</div>
            <div style={{ flex: 1 }}><div style={labelStyle}>Message (optional)</div>{inp('message', 'Deploy started')}</div>
          </div>
        );
      case 'http_request':
        return (
          <>
            <div style={{ display: 'flex', gap: 9, marginBottom: 9 }}>
              <div style={{ flex: 1 }}><div style={labelStyle}>URL</div>{inp('url', 'https://hooks.example.com/deploy')}</div>
              <div style={{ width: 80 }}><div style={labelStyle}>Method</div>{sel('method', ['GET', 'POST'])}</div>
            </div>
            <div style={{ marginBottom: 9 }}><div style={labelStyle}>Body (optional)</div>{inp('body', '{"event":"push"}')}</div>
          </>
        );
    }
  }

  render() {
    const { timing, actionType, failurePolicy, label, environments, scope } = this.state;
    return (
      <div style={{ border: '1px dashed #484848', borderRadius: 7, padding: 14, marginTop: 10, background: 'rgba(255,255,255,0.02)' }}>
        <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 11, color: '#efefef' }}>
          {this.props.existing ? 'Edit rule' : 'New rule'}
        </div>
        <div style={{ display: 'flex', gap: 9, marginBottom: 9 }}>
          <div style={{ flex: 1 }}>
            <div style={labelStyle}>When</div>
            <select value={timing} onChange={this.set('timing')} style={inputStyle}>
              {TIMINGS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div style={{ flex: 1 }}>
            <div style={labelStyle}>Action</div>
            <select value={actionType} onChange={this.onActionTypeChange} style={inputStyle}>
              {ACTION_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
        </div>
        {this.renderActionFields()}
        <div style={{ display: 'flex', gap: 9, marginBottom: 9 }}>
          <div style={{ flex: 1 }}>
            <div style={labelStyle}>On failure</div>
            <select value={failurePolicy} onChange={this.set('failurePolicy')} style={inputStyle}>
              {(['block', 'warn', 'silent'] as FailurePolicy[]).map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div style={{ flex: 1 }}>
            <div style={labelStyle}>Label (optional)</div>
            <input value={label} onChange={this.set('label')} placeholder="Custom display name" style={inputStyle} />
          </div>
        </div>
        {/* Environment filter */}
        <div style={{ marginBottom: 9 }}>
          <div style={labelStyle}>Environments (leave blank to run on all)</div>
          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            {ALL_ENVIRONMENTS.map(env => {
              const active = environments.includes(env);
              return (
                <button
                  key={env}
                  onClick={() => this.toggleEnvironment(env)}
                  style={{
                    padding: '3px 10px', borderRadius: 4, fontSize: 11, fontWeight: 600,
                    cursor: 'pointer', letterSpacing: '0.03em',
                    border: `1px solid ${active ? ENV_COLORS[env] : '#383838'}`,
                    background: active ? `${ENV_COLORS[env]}22` : 'transparent',
                    color: active ? ENV_COLORS[env] : '#555',
                  }}
                >
                  {env}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scope filter */}
        <div style={{ marginBottom: 9 }}>
          <div style={labelStyle}>Run when</div>
          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            {SCOPE_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => this.setState({ scope: opt.value })}
                title={opt.hint}
                style={{
                  padding: '3px 10px', borderRadius: 4, fontSize: 11, cursor: 'pointer',
                  border: `1px solid ${scope === opt.value ? '#51BB7B' : '#383838'}`,
                  background: scope === opt.value ? 'rgba(81,187,123,0.12)' : 'transparent',
                  color: scope === opt.value ? '#51BB7B' : '#555',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 7, marginTop: 6 }}>
          <button onClick={this.save} style={{ padding: '6px 13px', borderRadius: 5, border: 'none', background: '#51BB7B', color: '#111', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
            Save rule
          </button>
          <button onClick={this.props.onCancel} style={{ padding: '6px 13px', borderRadius: 5, border: '1px solid #383838', background: 'transparent', color: '#aaa', cursor: 'pointer', fontSize: 12 }}>
            Cancel
          </button>
        </div>
      </div>
    );
  }
}
