export const getServiceContainer = jest.fn(() => ({
  cradle: {
    wpCli: { run: jest.fn() },
    wpePush: { push: jest.fn() },
    wpePull: { pull: jest.fn() },
    siteData: { getSite: jest.fn() },
  },
}));
export class HooksMain {
  static addAction = jest.fn();
  static doActions = jest.fn();
}
