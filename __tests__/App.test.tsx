/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('@invertase/react-native-apple-authentication', () => ({
  __esModule: true,
  default: {
    Operation: {LOGIN: 'LOGIN'},
    Scope: {FULL_NAME: 'FULL_NAME', EMAIL: 'EMAIL'},
    performRequest: jest.fn(),
  },
}));

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(),
    signIn: jest.fn(),
    signOut: jest.fn(),
  },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
    removeItem: jest.fn(() => Promise.resolve()),
  },
}));

jest.mock('@react-native-firebase/auth', () => {
  const authInstance = {
    onAuthStateChanged: jest.fn(callback => {
      callback(null);
      return jest.fn();
    }),
    signInWithCredential: jest.fn(),
    signInWithEmailAndPassword: jest.fn(),
    createUserWithEmailAndPassword: jest.fn(),
    signOut: jest.fn(),
    currentUser: null,
  };

  return {
    __esModule: true,
    getAuth: jest.fn(() => authInstance),
    onAuthStateChanged: jest.fn((_auth, callback) => {
      callback(null);
      return jest.fn();
    }),
    signInWithEmailAndPassword: jest.fn(),
    createUserWithEmailAndPassword: jest.fn(),
    signInWithCredential: jest.fn(),
    signOut: jest.fn(),
    deleteUser: jest.fn(),
    updateProfile: jest.fn(),
    GoogleAuthProvider: {credential: jest.fn()},
    AppleAuthProvider: {credential: jest.fn()},
  };
});

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
