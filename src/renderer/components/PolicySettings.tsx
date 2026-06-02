import * as React from 'react';
import { PreflightPolicies, WpeEnvironment, DEFAULT_POLICIES } from '../../common/types';
import { IPC } from '../../common/constants';

interface Props { electron: any; }
interface State { policies: PreflightPolicies; saved: boolean; }

const ENVIRONMENTS: WpeEnvironment[] = ['production', 'staging', 'development'];

const ENV_COLORS: Record<WpeEnvironment, string> = {
  production:  '#e05252',
  staging:     '#f5a623',
  development: '#5ba3f5',
};

function EnvToggle({
  env, blocked, onToggle,
}: { env: WpeEnvironment; blocked: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      style={{
        padding: '4px 12px', borderRadius: 4, fontSize: 12, fontWeight: 600,
        cursor: 'pointer', letterSpacing: '0.03em', transition: 'all 140ms',
        border: `1px solid ${blocked ? ENV_COLORS[env] : '#383838'}`,
        background: blocked ? `${ENV_COLORS[env]}22` : 'transparent',
        color: blocked ? ENV_COLORS[env] : '#555',
      }}
    >
      {env}
    </button>
  );
}

export class PolicySettings extends React.Component<Props, State> {
  state: State = { policies: { ...DEFAULT_POLICIES }, saved: false };

  async componentDidMount() {
    const policies = await this.props.electron.ipcRenderer.invoke(IPC.GET_POLICIES);
    this.setState({ policies });
  }

  save = async (policies: PreflightPolicies) => {
    await this.props.electron.ipcRenderer.invoke(IPC.SET_POLICIES, policies);
    this.setState({ policies, saved: true });
    setTimeout(() => this.setState({ saved: false }), 2000);
  };

  togglePush = (env: WpeEnvironment) => {
    const { policies } = this.state;
    const blocked = policies.blockedPush.includes(env)
      ? policies.blockedPush.filter(e => e !== env)
      : [...policies.blockedPush, env];
    this.save({ ...policies, blockedPush: blocked });
  };

  togglePull = (env: WpeEnvironment) => {
    const { policies } = this.state;
    const blocked = policies.blockedPull.includes(env)
      ? policies.blockedPull.filter(e => e !== env)
      : [...policies.blockedPull, env];
    this.save({ ...policies, blockedPull: blocked });
  };

  render() {
    const { policies, saved } = this.state;
    return (
      <div style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: '#efefef', margin: 0 }}>
            Preflight — Push/Pull Policies
          </h3>
          {saved && (
            <span style={{ fontSize: 11, color: '#51BB7B' }}>Saved ✓</span>
          )}
        </div>
        <p style={{ fontSize: 11, color: '#666', marginBottom: 20, lineHeight: 1.5 }}>
          Blocked environments are hard-stopped before any checks run. Use this to
          prevent accidental pushes to production, regardless of which rules are configured.
        </p>

        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: '#666', letterSpacing: '0.08em', textTransform: 'uppercase' as const, marginBottom: 8 }}>
            Never push to
          </div>
          <div style={{ display: 'flex', gap: 7 }}>
            {ENVIRONMENTS.map(env => (
              <EnvToggle
                key={env}
                env={env}
                blocked={policies.blockedPush.includes(env)}
                onToggle={() => this.togglePush(env)}
              />
            ))}
          </div>
          {policies.blockedPush.length > 0 && (
            <div style={{ marginTop: 8, fontSize: 11, color: '#666' }}>
              Push to {policies.blockedPush.join(', ')} is blocked — Preflight will abort before any checks run.
            </div>
          )}
        </div>

        <div>
          <div style={{ fontSize: 10, fontWeight: 600, color: '#666', letterSpacing: '0.08em', textTransform: 'uppercase' as const, marginBottom: 8 }}>
            Never pull from
          </div>
          <div style={{ display: 'flex', gap: 7 }}>
            {ENVIRONMENTS.map(env => (
              <EnvToggle
                key={env}
                env={env}
                blocked={policies.blockedPull.includes(env)}
                onToggle={() => this.togglePull(env)}
              />
            ))}
          </div>
          {policies.blockedPull.length > 0 && (
            <div style={{ marginTop: 8, fontSize: 11, color: '#666' }}>
              Pull from {policies.blockedPull.join(', ')} is blocked.
            </div>
          )}
        </div>
      </div>
    );
  }
}
