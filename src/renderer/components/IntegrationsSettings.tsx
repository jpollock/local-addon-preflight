import * as React from 'react';
import { v4 as uuid } from 'uuid';
import { PreflightDestination, DestinationType } from '../../common/types';
import { IPC } from '../../common/constants';

interface Props { electron: any; }
interface State {
  destinations: PreflightDestination[];
  adding: boolean;
  editType: DestinationType;
  editLabel: string;
  editWebhookUrl: string;
}

const inputStyle = { padding: '6px 9px', background: '#1e1e1e', border: '1px solid #383838', borderRadius: 5, color: '#efefef', fontSize: 12, flex: 1 as const };

const TYPE_LABELS: Record<DestinationType, string> = {
  slack:   'Slack',
  webhook: 'Webhook',
};

const TYPE_PLACEHOLDERS: Record<DestinationType, string> = {
  slack:   'https://hooks.slack.com/services/...',
  webhook: 'https://your-endpoint.com/hook',
};

const TYPE_HINTS: Record<DestinationType, string> = {
  slack:   'Incoming Webhook URL from Slack App settings',
  webhook: 'Any HTTP endpoint — works with Zapier, Make, Discord, n8n, custom APIs',
};

export class IntegrationsSettings extends React.Component<Props, State> {
  state: State = { destinations: [], adding: false, editType: 'slack', editLabel: '', editWebhookUrl: '' };

  async componentDidMount() {
    const destinations = await this.props.electron.ipcRenderer.invoke(IPC.GET_INTEGRATIONS);
    this.setState({ destinations });
  }

  save = async (destinations: PreflightDestination[]) => {
    await this.props.electron.ipcRenderer.invoke(IPC.SET_INTEGRATIONS, destinations);
    this.setState({ destinations });
  };

  add = async () => {
    const { editType, editLabel, editWebhookUrl } = this.state;
    if (!editWebhookUrl.trim()) return;
    const dest: PreflightDestination = {
      id: uuid(),
      type: editType,
      label: editLabel.trim() || TYPE_LABELS[editType],
      webhookUrl: editWebhookUrl.trim(),
    };
    await this.save([...this.state.destinations, dest]);
    this.setState({ adding: false, editLabel: '', editWebhookUrl: '' });
  };

  remove = async (id: string) => {
    await this.save(this.state.destinations.filter(d => d.id !== id));
  };

  render() {
    const { destinations, adding, editType, editLabel, editWebhookUrl } = this.state;
    return (
      <div style={{ padding: 20 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, color: '#efefef', marginBottom: 4 }}>
          Preflight — Notification Destinations
        </h3>
        <p style={{ fontSize: 11, color: '#666', marginBottom: 16, lineHeight: 1.5 }}>
          Configure where preflight sends notifications. Notify rules reference a destination by name.
        </p>

        {destinations.map(d => (
          <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 13px', background: '#303030', border: '1px solid #383838', borderRadius: 7, marginBottom: 6 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12.5, fontWeight: 500, color: '#efefef' }}>{d.label}</div>
              <div style={{ fontSize: 11, color: '#555', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>
                {d.webhookUrl}
              </div>
            </div>
            <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 3, background: 'rgba(74,158,255,0.14)', color: '#5ba3f5', flexShrink: 0 }}>
              {TYPE_LABELS[d.type] ?? d.type}
            </span>
            <button onClick={() => this.remove(d.id)} style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer', fontSize: 16, flexShrink: 0 }}>
              ×
            </button>
          </div>
        ))}

        {!adding ? (
          <button
            onClick={() => this.setState({ adding: true })}
            style={{ marginTop: 8, padding: '6px 13px', borderRadius: 5, border: '1px solid #383838', background: 'transparent', color: '#aaa', cursor: 'pointer', fontSize: 12 }}
          >
            + Add destination
          </button>
        ) : (
          <div style={{ marginTop: 10, border: '1px dashed #484848', borderRadius: 7, padding: 14, display: 'flex', flexDirection: 'column' as const, gap: 8 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <select
                value={editType}
                onChange={e => this.setState({ editType: e.target.value as DestinationType, editWebhookUrl: '' })}
                style={{ padding: '6px 9px', background: '#1e1e1e', border: '1px solid #383838', borderRadius: 5, color: '#efefef', fontSize: 12 }}
              >
                <option value="slack">Slack</option>
                <option value="webhook">Webhook</option>
              </select>
              <input
                value={editLabel}
                onChange={e => this.setState({ editLabel: e.target.value })}
                placeholder={`Label (e.g. ${editType === 'slack' ? 'Team Slack' : 'Deploy hook'})`}
                style={inputStyle}
              />
            </div>
            <input
              value={editWebhookUrl}
              onChange={e => this.setState({ editWebhookUrl: e.target.value })}
              placeholder={TYPE_PLACEHOLDERS[editType]}
              style={inputStyle}
            />
            <div style={{ fontSize: 10, color: '#555', marginTop: -4 }}>
              {TYPE_HINTS[editType]}
            </div>
            <div style={{ display: 'flex', gap: 7 }}>
              <button
                onClick={this.add}
                disabled={!editWebhookUrl.trim()}
                style={{ padding: '6px 13px', borderRadius: 5, border: 'none', background: editWebhookUrl.trim() ? '#51BB7B' : '#333', color: editWebhookUrl.trim() ? '#111' : '#555', cursor: editWebhookUrl.trim() ? 'pointer' : 'default', fontSize: 12, fontWeight: 600 }}
              >
                Add
              </button>
              <button
                onClick={() => this.setState({ adding: false, editLabel: '', editWebhookUrl: '' })}
                style={{ padding: '6px 13px', borderRadius: 5, border: '1px solid #383838', background: 'transparent', color: '#aaa', cursor: 'pointer', fontSize: 12 }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
}
