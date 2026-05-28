import * as React from 'react';
import { RunOutcome } from '../../common/types';

interface StepState {
  stepId: string;
  name: string;
  status: 'pending' | 'running' | 'passed' | 'warned' | 'failed' | 'skipped';
  durationMs?: number;
  message?: string;
}

interface Props { onClose: () => void; }
interface State { steps: StepState[]; outcome: RunOutcome | null; }

export class ProgressModal extends React.Component<Props, State> {
  state: State = { steps: [], outcome: null };

  addStep(stepId: string, name: string) {
    this.setState(s => ({ steps: [...s.steps, { stepId, name, status: 'running' }] }));
  }

  updateStep(stepId: string, update: Partial<Omit<StepState, 'stepId' | 'name'>>) {
    this.setState(s => ({
      steps: s.steps.map(st => st.stepId === stepId ? { ...st, ...update } : st),
    }));
  }

  complete(outcome: RunOutcome) {
    this.setState({ outcome });
  }

  render() {
    const { steps, outcome } = this.state;
    const icons: Record<string, string> = { passed: '✓', failed: '✗', warned: '⚠', skipped: '–', running: '…', pending: '○' };
    const colors: Record<string, string> = { passed: '#51BB7B', failed: '#e05252', warned: '#f5c842', skipped: '#555', running: '#5ba3f5', pending: '#555' };

    return (
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ background: '#2a2a2a', border: '1px solid #383838', borderRadius: 10, width: 440, boxShadow: '0 24px 60px rgba(0,0,0,0.6)' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid #383838', fontSize: 13, fontWeight: 600, color: '#efefef' }}>
            {outcome
              ? outcome === 'blocked'
                ? '✗ Preflight failed — push blocked'
                : outcome === 'warned'
                ? '⚠ Push completed with warnings'
                : '✓ All checks passed'
              : '✈ Running preflight checks…'}
          </div>
          {steps.map((step, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '10px 18px', borderBottom: '1px solid rgba(255,255,255,0.04)', fontSize: 12 }}>
              <span style={{ color: colors[step.status], width: 14, textAlign: 'center', flexShrink: 0 }}>
                {icons[step.status]}
              </span>
              <span style={{ flex: 1, color: step.status === 'pending' ? '#555' : '#efefef' }}>
                {step.name}
              </span>
              {step.durationMs != null && (
                <span style={{ fontSize: 10, color: '#555', fontFamily: 'monospace' }}>
                  {`${step.durationMs}ms`}
                </span>
              )}
            </div>
          ))}
          {outcome && (
            <div style={{ padding: '12px 18px', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={this.props.onClose}
                style={{ padding: '6px 14px', borderRadius: 5, border: '1px solid #383838', background: 'transparent', color: '#aaa', cursor: 'pointer', fontSize: 12 }}
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }
}
