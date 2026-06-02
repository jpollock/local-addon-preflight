import * as React from 'react';
import { PreflightRule, RunRecord, Timing } from '../../common/types';
import { IPC } from '../../common/constants';
import { RuleCard } from './RuleCard';
import { AddRuleForm } from './AddRuleForm';
import { PolicySettings } from './PolicySettings';

interface Props { site: any; electron: any; }
interface State {
  rules: PreflightRule[];
  history: RunRecord[];
  editing: PreflightRule | null;
  showAddForm: boolean;
  loading: boolean;
  dryRunning: boolean;
}

const TIMING_GROUPS: { key: Timing; label: string }[] = [
  { key: 'before_push', label: 'Before Push' },
  { key: 'after_push',  label: 'After Push' },
  { key: 'before_pull', label: 'Before Pull' },
  { key: 'after_pull',  label: 'After Pull' },
];

export class PreflightTab extends React.Component<Props, State> {
  state: State = { rules: [], history: [], editing: null, showAddForm: false, loading: true, dryRunning: false };

  async componentDidMount() {
    const { electron, site } = this.props;
    const [rules, history] = await Promise.all([
      electron.ipcRenderer.invoke(IPC.GET_RULES, site.id),
      electron.ipcRenderer.invoke(IPC.GET_HISTORY, site.id),
    ]);
    this.setState({ rules, history, loading: false });
  }

  save = async (rules: PreflightRule[]) => {
    await this.props.electron.ipcRenderer.invoke(IPC.SET_RULES, this.props.site.id, rules);
    this.setState({ rules });
  };

  toggle = async (id: string, enabled: boolean) => {
    const rules = this.state.rules.map(r => r.id === id ? { ...r, enabled } : r);
    await this.save(rules);
  };

  onDelete = async (id: string) => {
    const rules = this.state.rules.filter(r => r.id !== id);
    await this.save(rules);
  };

  onSaveRule = async (rule: PreflightRule) => {
    const exists = this.state.rules.some(r => r.id === rule.id);
    const rules = exists
      ? this.state.rules.map(r => r.id === rule.id ? rule : r)
      : [...this.state.rules, rule];
    await this.save(rules);
    this.setState({ editing: null, showAddForm: false });
  };

  dryRun = async () => {
    this.setState({ dryRunning: true });
    try {
      await this.props.electron.ipcRenderer.invoke('preflight:dryRun', this.props.site.id);
    } finally {
      this.setState({ dryRunning: false });
    }
  };

  render() {
    const { rules, history, editing, showAddForm, loading, dryRunning } = this.state;
    const { site } = this.props;

    if (loading) {
      return <div style={{ padding: 20, color: '#666', fontSize: 13 }}>Loading...</div>;
    }

    const lastRun = history[0] ?? null;

    return (
      <div style={{ padding: '18px 22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: '#efefef' }}>{`Rules for ${site.name}`}</div>
          <div style={{ display: 'flex', gap: 7 }}>
            <button
              onClick={this.dryRun}
              disabled={dryRunning}
              style={{ padding: '6px 13px', borderRadius: 5, border: '1px solid #383838', background: 'transparent', color: dryRunning ? '#555' : '#aaa', cursor: dryRunning ? 'default' : 'pointer', fontSize: 12 }}
            >
              {dryRunning ? 'Running...' : '▶ Dry run'}
            </button>
            <button
              onClick={() => this.setState({ showAddForm: !showAddForm, editing: null })}
              style={{ padding: '6px 13px', borderRadius: 5, border: 'none', background: '#51BB7B', color: '#111', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
            >
              + Add rule
            </button>
          </div>
        </div>

        {lastRun && (
          <div style={{ fontSize: 11, color: lastRun.outcome === 'blocked' ? '#e05252' : lastRun.outcome === 'warned' ? '#f5c842' : '#51BB7B', marginBottom: 12 }}>
            {`Last run: ${lastRun.outcome} (${new Date(lastRun.startedAt).toLocaleString()})`}
          </div>
        )}

        {TIMING_GROUPS.map(({ key, label }) => {
          const group = rules.filter(r => r.timing === key);
          if (group.length === 0) return null;
          return (
            <div key={key} style={{ marginBottom: 4 }}>
              <div style={{ fontSize: 10.5, fontWeight: 600, color: '#666', letterSpacing: '0.09em', textTransform: 'uppercase' as const, marginBottom: 7, marginTop: 12 }}>
                {label}
              </div>
              {group.map(rule => (
                !editing || editing.id !== rule.id
                  ? <RuleCard key={rule.id} rule={rule} onToggle={this.toggle} onEdit={r => this.setState({ editing: r, showAddForm: false })} onDelete={this.onDelete} />
                  : <AddRuleForm key={rule.id} siteId={site.id} existing={editing} onSave={this.onSaveRule} onCancel={() => this.setState({ editing: null })} />
              ))}
            </div>
          );
        })}

        {showAddForm && (
          <AddRuleForm siteId={site.id} onSave={this.onSaveRule} onCancel={() => this.setState({ showAddForm: false })} />
        )}

        {rules.length === 0 && !showAddForm && (
          <div style={{ color: '#555', fontSize: 13, marginTop: 20, textAlign: 'center' as const }}>
            No rules yet. Click &quot;+ Add rule&quot; to get started.
          </div>
        )}

        {/* Per-site environment policies — shown below rules */}
        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #383838' }}>
          <PolicySettings siteId={site.id} electron={this.props.electron} />
        </div>
      </div>
    );
  }
}
