import { PreflightTab } from './components/PreflightTab';
import { ConfirmationModal } from './components/ConfirmationModal';
import { ProgressModal } from './components/ProgressModal';
import { PolicyBlockedModal } from './components/PolicyBlockedModal';
import { IntegrationsSettings } from './components/IntegrationsSettings';
import { PolicySettings } from './components/PolicySettings';
import { IPC } from '../common/constants';
import { PreflightRule, RunOutcome } from '../common/types';

export default function renderer(context: any): void {
  const { React, hooks, ReactRouter } = context;
  const { Route, NavLink } = ReactRouter;
  const electron = context.electron || (window as any).electron;
  const ReactDOM = require('react-dom');

  // ── Preflight tab in site info panel ──────────────────────────────────
  hooks.addContent('SiteInfo_TabNav_Items', (site: any) => {
    if (!site?.hostConnections?.length) return null;
    return React.createElement(NavLink, {
      to: `/main/site-info/${site.id}/preflight`,
      activeClassName: 'active',
    }, '✈ Preflight');
  }, 1);

  hooks.addContent('routes[site-info]', ({ routeChildrenProps }: any) => {
    const site = routeChildrenProps?.site;
    return React.createElement(Route, {
      path: `/main/site-info/${site?.id}/preflight`,
      render: () => React.createElement(PreflightTab, { site, electron }),
    });
  });

  // ── Preferences page for integrations ────────────────────────────────
  hooks.addFilter('preferencesMenuItems', (items: any[]) => [
    ...items,
    {
      path: '/preflight-policies',
      displayName: 'Preflight Policies',
      sections: (props: any) => React.createElement(PolicySettings, { ...props, electron }),
      onApply: async () => {},
    },
    {
      path: '/preflight-destinations',
      displayName: 'Preflight Destinations',
      sections: (props: any) => React.createElement(IntegrationsSettings, { ...props, electron }),
      onApply: async () => {},
    },
  ]);

  // ── Confirmation + Progress modals ────────────────────────────────────
  let confirmContainer: HTMLDivElement | null = null;
  let getProgress: (() => ProgressModal | null) | null = null;

  const mountConfirm = (rules: PreflightRule[], trigger: 'push' | 'pull', correlationId: string, context?: any) => {
    if (!confirmContainer) {
      confirmContainer = document.createElement('div');
      document.body.appendChild(confirmContainer);
    }
    ReactDOM.render(
      React.createElement(ConfirmationModal, {
        rules, trigger, correlationId, context, electron,
        onDismiss: () => ReactDOM.unmountComponentAtNode(confirmContainer!),
      }),
      confirmContainer,
    );
  };

  const mountProgress = (): (() => ProgressModal | null) => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    let ref: ProgressModal | null = null;
    ReactDOM.render(
      React.createElement(ProgressModal, {
        ref: (r: ProgressModal | null) => { ref = r; },
        onClose: () => { ReactDOM.unmountComponentAtNode(container); container.remove(); getProgress = null; },
      }),
      container,
    );
    return () => ref;
  };

  electron.ipcRenderer.on(IPC.CONFIRM, (_: any, { rules, trigger, correlationId, context }: { rules: PreflightRule[]; trigger: 'push' | 'pull'; correlationId: string; context?: any }) => {
    mountConfirm(rules, trigger, correlationId, context);
  });

  electron.ipcRenderer.on(IPC.STEP_START, (_: any, { stepId, name }: any) => {
    if (!getProgress) getProgress = mountProgress();
    getProgress()?.addStep(stepId, name);
  });

  electron.ipcRenderer.on(IPC.STEP_DONE, (_: any, { stepId, durationMs }: any) => {
    getProgress?.()?.updateStep(stepId, { status: 'passed', durationMs });
  });

  electron.ipcRenderer.on(IPC.STEP_WARN, (_: any, { stepId, message }: any) => {
    getProgress?.()?.updateStep(stepId, { status: 'warned', message });
  });

  electron.ipcRenderer.on(IPC.STEP_FAIL, (_: any, { stepId, message }: any) => {
    getProgress?.()?.updateStep(stepId, { status: 'failed', message });
  });

  electron.ipcRenderer.on(IPC.RUN_COMPLETE, (_: any, { outcome }: { outcome: RunOutcome }) => {
    getProgress?.()?.complete(outcome);
  });

  // ── Policy blocked modal ──────────────────────────────────────────────
  electron.ipcRenderer.on(IPC.POLICY_BLOCKED, (_: any, { operation, environment, message }: any) => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    ReactDOM.render(
      React.createElement(PolicyBlockedModal, {
        operation, environment, message,
        onClose: () => { ReactDOM.unmountComponentAtNode(container); container.remove(); },
      }),
      container,
    );
  });
}
