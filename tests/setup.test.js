// Basic test to verify Jest setup is working
describe('Project Setup', () => {
  test('Jest is configured correctly', () => {
    expect(true).toBe(true);
  });

  test('fast-check is available', () => {
    const fc = require('fast-check');
    expect(fc).toBeDefined();
    expect(typeof fc.assert).toBe('function');
  });

  test('Node.js modules are accessible', () => {
    const fs = require('fs');
    const path = require('path');
    expect(fs).toBeDefined();
    expect(path).toBeDefined();
  });
});