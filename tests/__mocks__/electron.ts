export const ipcMain = {
  on: jest.fn(),
  handle: jest.fn(),
  emit: jest.fn(),
};
export const ipcRenderer = {
  on: jest.fn(),
  invoke: jest.fn(),
  send: jest.fn(),
};
export const dialog = { showErrorBox: jest.fn() };
export const app = { getPath: jest.fn(() => '/tmp/test-userdata') };
