import { BrowserWindow } from 'electron';

/**
 * Detect whether preflight is running in a headless (non-interactive) context.
 *
 * When a user clicks Push/Pull in Local's UI, the Local window is focused.
 * When the same operation is triggered programmatically — via Nexus AI MCP tools,
 * CLI, or any code path that calls wpePush.push()/wpePull.pull() directly — no
 * Local window is focused.
 *
 * This lets preflight adapt:
 *   - Interactive: show confirmation modal, show progress modal, let user decide
 *   - Headless: auto-confirm, run checks silently, block or proceed based on outcome
 */
export function isHeadless(): boolean {
  // getFocusedWindow() returns the BrowserWindow that currently has focus,
  // or null if no Local window is focused. A focused window means a user is
  // actively interacting with Local; null means the call originated from
  // a background process (MCP tool, CLI, programmatic API).
  return BrowserWindow.getFocusedWindow() === null;
}
