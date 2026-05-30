// Minimal Electron type stub for TypeScript compilation.
// The real electron module is provided by the Local host app at runtime.
declare module 'electron' {
  export const ipcMain: {
    on(channel: string, listener: (event: any, ...args: any[]) => void): any;
    handle(channel: string, listener: (event: any, ...args: any[]) => Promise<any> | any): any;
    removeHandler(channel: string): void;
  };

  export class BrowserWindow {
    static getAllWindows(): BrowserWindow[];
    static getFocusedWindow(): BrowserWindow | null;
    isDestroyed(): boolean;
    readonly webContents: {
      send(channel: string, ...args: any[]): void;
    };
  }
}
