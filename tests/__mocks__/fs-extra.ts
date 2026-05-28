const store: Record<string, any> = {};
export const outputJSON = jest.fn(async (path: string, data: any) => { store[path] = data; });
export const readJSON = jest.fn(async (path: string) => {
  if (!store[path]) throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
  return store[path];
});
export const pathExists = jest.fn(async (path: string) => !!store[path]);
export const ensureDir = jest.fn(async () => {});
export const __store = store;
export const __reset = () => Object.keys(store).forEach(k => delete store[k]);
