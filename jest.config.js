module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  moduleNameMapper: {
    '^@getflywheel/local/main$': '<rootDir>/tests/__mocks__/local-main.ts',
    '^@getflywheel/local-components$': '<rootDir>/tests/__mocks__/local-components.ts',
    '^electron$': '<rootDir>/tests/__mocks__/electron.ts',
    '^fs-extra$': '<rootDir>/tests/__mocks__/fs-extra.ts',
  },
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  testTimeout: 10000,
  forceExit: true,
};
