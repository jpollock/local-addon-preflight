import * as React from 'react';

interface Props {
  operation: 'push' | 'pull';
  environment: string;
  message: string;
  onClose: () => void;
}

export function PolicyBlockedModal({ operation, environment, onClose }: Props): React.ReactElement {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)',
      zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{
        background: '#2a2a2a', border: '1px solid #e0525244', borderRadius: 10,
        width: 380, padding: '20px', boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <span style={{ fontSize: 20 }}>🚫</span>
          <h3 style={{ margin: 0, fontSize: 15, color: '#e05252' }}>
            {operation === 'push' ? 'Push' : 'Pull'} blocked by policy
          </h3>
        </div>
        <p style={{ fontSize: 13, color: '#aaa', marginBottom: 6, lineHeight: 1.6 }}>
          Preflight is configured to never{' '}
          <strong style={{ color: '#efefef' }}>{operation}</strong>{' '}
          to/from{' '}
          <strong style={{ color: '#e05252' }}>{environment}</strong>.
        </p>
        <p style={{ fontSize: 11, color: '#555', marginBottom: 18, lineHeight: 1.5 }}>
          Change this in Local Preferences → Preflight → Push/Pull Policies.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            style={{
              padding: '6px 18px', borderRadius: 5, border: 'none',
              background: '#383838', color: '#efefef', cursor: 'pointer', fontSize: 12,
            }}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
