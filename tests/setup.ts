beforeEach(() => {
  jest.clearAllMocks();
  const fse = require('fs-extra');
  if (fse.__reset) fse.__reset();
});
