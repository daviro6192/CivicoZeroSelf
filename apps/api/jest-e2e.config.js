/** @type {import('jest').Config} */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts', 'tsx'],
  rootDir: '.',
  testRegex: '.e2e-spec.ts$',
  transform: { '^.+\\.(t|j)sx?$': 'ts-jest' },
  transformIgnorePatterns: [
    'node_modules/(?!(.pnpm|@scure|@noble|@otplib|otplib)/)',
  ],
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/test/setup.ts'],
  moduleNameMapper: {
    '^@civicozero/shared(.*)$': '<rootDir>/../../packages/shared/src$1',
  },
  testTimeout: 60000,
  forceExit: true,
};
