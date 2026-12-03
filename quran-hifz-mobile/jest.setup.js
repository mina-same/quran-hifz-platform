// Reanimated 4 / Worklets have no native part under Jest — use their shipped mocks.
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => {
  const mock = require('react-native-reanimated/mock');
  // Not in the shipped mock.
  return { ...mock, useReducedMotion: () => false };
});
// The portal store persists to AsyncStorage / SecureStore — in-memory mocks.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
