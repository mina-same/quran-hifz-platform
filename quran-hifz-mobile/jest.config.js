module.exports = {
  preset: 'jest-expo',
  testPathIgnorePatterns: ['/node_modules/', '/ios/', '/android/'],
  setupFiles: ['<rootDir>/jest.setup.js'],
};
