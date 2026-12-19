import test from 'node:test';
import assert from 'node:assert/strict';
import { detectEnvironment, APP_ENV, scopedName } from '../js/environment.js';

test('GitHub Pages staging path is isolated', () => {
  assert.equal(detectEnvironment('/Nightlamp-Bible-Staging/'), 'staging');
  assert.equal(detectEnvironment('/Nightlamp-Bible-Staging/index.html'), 'staging');
  assert.equal(detectEnvironment('/Nightlamp-Bible/'), 'production');
});

test('staging can be explicitly selected for local development', () => {
  assert.equal(detectEnvironment('/', '?nl-env=staging'), 'staging');
  assert.equal(detectEnvironment('/local-preview/', '?nl-env=staging'), 'staging');
});

test('unknown paths default to production behavior', () => {
  assert.equal(detectEnvironment('/'), 'production');
  assert.equal(detectEnvironment('/Nightlamp-Bible-Stage/'), 'production');
});

test('canonical production path cannot be switched to staging with a local override',()=>{assert.equal(detectEnvironment('/Nightlamp-Bible/index.html','?nl-env=staging'),'production');});

test('production distribution retains existing storage',()=>{assert.equal(APP_ENV,'production');assert.equal(scopedName('nightlamp'),'nightlamp')});
