import assert from 'node:assert/strict';
import test from 'node:test';
import EmailService from '../services/email.js';

test('password reset contains the temporary password in both email formats', async () => {
  const mail = new EmailService('support@example.org', { jsonTransport: true }, 'email-templates');
  const result = await mail.sendMail('user@example.org', 'Reset', 'password_reset', {
    temp_password: 'Test_1-x',
  });
  const { text, html } = JSON.parse(result.message);
  assert.match(html, /<strong>Test_1-x<\/strong>/);
  assert.match(text, /\nTest_1-x\n/);
  assert.doesNotMatch(text, /<[^>]+>/);
});
