/** @type {import('jest').Config} */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts', 'tsx'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: { '^.+\\.tsx?$': 'ts-jest' },
  collectCoverageFrom: ['**/*.ts', '!**/__tests__/**', '!**/node_modules/**'],
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
  // ts-jest workers accumulate heap across suites; recycle them before the
  // node --max-old-space-size limit is hit in ci.
  workerIdleMemoryLimit: '1500MB',
  moduleNameMapper: {
    '^@civicozero/shared(.*)$': '<rootDir>/../../../packages/shared/src$1',
  },
};
