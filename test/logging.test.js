import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import express from 'express';
import accountRoutes from '../routes/account.js';
import log from '../utils/log.js';

test('failed authentication never logs submitted values or exception details', async t => {
  const lines = [];
  const record = (...args) => lines.push(args.map(String).join(' '));
  t.mock.method(log, 'createLogger', () => ({ error: record, debug: record, info: record }));
  const app = express();
  app.use(express.json());
  const reject = async () => { throw new Error('private-db-message'); };
  app.ctx = { userService: {
    login: reject, register: reject, sendResetPasswordEmail: reject,
    validateAndDecodeToken: reject, validateAndGenerateRefreshedTokens: reject,
  } };
  accountRoutes(app);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await new Promise(resolve => server.once('listening', resolve));
  const fields = ['username', 'email', 'password', 'emailUsername', 'token', 'refreshToken'];
  const body = JSON.stringify(Object.fromEntries(fields.map(k => [k, 'private-' + k])));
  for (const route of ['login', 'register', 'forgot-password', 'validate-token', 'refresh-token']) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/account/' + route, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body,
    });
    assert.ok([400, 403].includes(response.status));
    await response.text();
  }
  assert.ok(lines.length >= 5);
  assert.doesNotMatch(lines.join('\n'), /private-/);
});

test('request logging uses fixed messages and database query logging stays disabled', () => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  assert.match(read('DB-config.js'), /logging:\s*false/);
  const files = ['server.js', 'DB-config.js'];
  for (const dir of ['routes', 'services']) {
    for (const file of readdirSync(new URL('../' + dir, import.meta.url))) {
      if (file.endsWith('.js')) files.push(dir + '/' + file);
    }
  }
  for (const file of files) {
    for (const line of read(file).split('\n')) {
      if (/\b(logger|console)\.\w+\(/.test(line)) {
        assert.match(line, /^\s*logger\.\w+\(("[^"]*"|'[^']*')\);\s*$/, file + ': ' + line);
      }
    }
  }
});
