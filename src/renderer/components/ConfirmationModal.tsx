import * as React from 'react';
import { PreflightRule } from '../../common/types';
import { IPC } from '../../common/constants';

interface Props {
  rules: PreflightRule[];
  trigger: 'push' | 'pull';
  correlationId: string;
  electron: any;
  onDismiss: () => void;
}

function ruleSummary(rule: PreflightRule): string {
  if (rule.label) return rule.label;
  const a = rule.action;
  switch (a.type) {
    case 'activate_plugin':
    case 'deactivate_plugin': return `${a.type.replace('_', ' ')} ${a.plugin}`;
    case 'wp_cli':            return `wp ${a.command}`;
    case 'run_script':        return a.path;
    case 'notify':            return `Notify ${a.destinationId}`;
    case 'http_request':      return `${a.method} ${a.url}`;
    default:                  return (a as any).type;
  }
}

export function ConfirmationModal({ rules, trigger, correlationId, electron, onDismiss }: Props): React.ReactElement | null {
  const before = rules.filter(r => r.timing.startsWith('before'));
  const after  = rules.filter(r => r.timing.startsWith('after'));

  const confirm = () => {
    electron.ipcRenderer.send(IPC.CONFIRMED, correlationId);
    onDismiss();
  };

  const cancel = () => {
    electron.ipcRenderer.send(IPC.CANCELLED, correlationId);
    onDismiss();
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)',
      zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{
        background: '#2a2a2a', border: '1px solid #383838', borderRadius: 10,
        width: 400, padding: '20px', boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
      }}>
        <h3 style={{ margin: '0 0 16px', fontSize: 15, color: '#efefef' }}>
          {`✈ ${trigger === 'push' ? 'Push' : 'Pull'} Preflight`}
        </h3>
        {before.length > 0 && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: '#666', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
              {`Before ${trigger} (${before.length})`}
            </div>
            {before.map(r => (
              <div key={r.id} style={{ fontSize: 12, color: '#aaa', marginBottom: 3 }}>
                {`→ ${ruleSummary(r)}`}
              </div>
            ))}
          </div>
        )}
        {after.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: '#666', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
              {`After ${trigger} (${after.length})`}
            </div>
            {after.map(r => (
              <div key={r.id} style={{ fontSize: 12, color: '#aaa', marginBottom: 3 }}>
                {`→ ${ruleSummary(r)}`}
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button
            onClick={cancel}
            style={{ padding: '6px 14px', borderRadius: 5, border: '1px solid #383838', background: 'transparent', color: '#aaa', cursor: 'pointer', fontSize: 12 }}
          >
            Cancel
          </button>
          <button
            onClick={confirm}
            style={{ padding: '6px 14px', borderRadius: 5, border: 'none', background: '#51BB7B', color: '#111', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
          >
            Run checks →
          </button>
        </div>
      </div>
    </div>
  );
}
