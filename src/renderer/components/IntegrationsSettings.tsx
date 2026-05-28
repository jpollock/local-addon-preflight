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
  editWebhook: string;
  editAddress: string;
}

const inputStyle = { padding: '6px 9px', background: '#1e1e1e', border: '1px solid #383838', borderRadius: 5, color: '#efefef', fontSize: 12, flex: 1 as const };

export class IntegrationsSettings extends React.Component<Props, State> {
  state: State = { destinations: [], adding: false, editType: 'slack', editLabel: '', editWebhook: '', editAddress: '' };

  async componentDidMount() {
    const destinations = await this.props.electron.ipcRenderer.invoke(IPC.GET_INTEGRATIONS);
    this.setState({ destinations });
  }

  save = async (destinations: PreflightDestination[]) => {
    await this.props.electron.ipcRenderer.invoke(IPC.SET_INTEGRATIONS, destinations);
    this.setState({ destinations });
  };

  add = async () => {
    const { editType, editLabel, editWebhook, editAddress } = this.state;
    const dest: PreflightDestination = {
      id: uuid(), type: editType, label: editLabel || editType,
      ...(editType === 'slack' ? { webhookUrl: editWebhook } : { address: editAddress }),
    };
    await this.save([...this.state.destinations, dest]);
    this.setState({ adding: false, editLabel: '', editWebhook: '', editAddress: '' });
  };

  remove = async (id: string) => {
    await this.save(this.state.destinations.filter(d => d.id !== id));
  };

  render() {
    const { destinations, adding, editType, editLabel, editWebhook, editAddress } = this.state;
    return (
      <div style={{ padding: 20 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, color: '#efefef', marginBottom: 16 }}>
          Preflight — Notification Destinations
        </h3>
        {destinations.map(d => (
          <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 13px', background: '#303030', border: '1px solid #383838', borderRadius: 7, marginBottom: 6 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 500, color: '#efefef' }}>{d.label}</div>
              <div style={{ fontSize: 11, color: '#555' }}>{d.type === 'slack' ? d.webhookUrl : d.address}</div>
            </div>
            <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 3, background: 'rgba(74,158,255,0.14)', color: '#5ba3f5' }}>
              {d.type}
            </span>
            <button onClick={() => this.remove(d.id)} style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer', fontSize: 16 }}>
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
                onChange={e => this.setState({ editType: e.target.value as DestinationType })}
                style={{ padding: '6px 9px', background: '#1e1e1e', border: '1px solid #383838', borderRadius: 5, color: '#efefef', fontSize: 12 }}
              >
                <option value="slack">slack</option>
                <option value="email">email</option>
              </select>
              <input value={editLabel} onChange={e => this.setState({ editLabel: e.target.value })} placeholder="Label (e.g. Team Slack)" style={inputStyle} />
            </div>
            {editType === 'slack'
              ? <input value={editWebhook} onChange={e => this.setState({ editWebhook: e.target.value })} placeholder="Webhook URL" style={inputStyle} />
              : <input value={editAddress} onChange={e => this.setState({ editAddress: e.target.value })} placeholder="Email address" style={inputStyle} />
            }
            <div style={{ display: 'flex', gap: 7 }}>
              <button onClick={this.add} style={{ padding: '6px 13px', borderRadius: 5, border: 'none', background: '#51BB7B', color: '#111', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
                Add
              </button>
              <button onClick={() => this.setState({ adding: false })} style={{ padding: '6px 13px', borderRadius: 5, border: '1px solid #383838', background: 'transparent', color: '#aaa', cursor: 'pointer', fontSize: 12 }}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
}
