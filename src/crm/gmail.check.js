// Run: node src/crm/gmail.check.js
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { buildMessage } from './gmail.js';

const msg = buildMessage({ to: 'a@b.co\r\nBcc: evil@x.co', subject: 'Re: café\nBcc: x', body: 'Héllo\nthere' });
const [head, body] = msg.split('\r\n\r\n');
assert.equal(head.split('\r\n').length, 5, 'no injected header lines');
assert.ok(!/^Bcc:/m.test(head));
assert.equal(head.split('\r\n')[0], 'To: a@b.co Bcc: evil@x.co');
assert.equal(Buffer.from(body, 'base64').toString('utf8'), 'Héllo\nthere');
assert.equal(Buffer.from(head.match(/=\?UTF-8\?B\?(.+)\?=/)[1], 'base64').toString('utf8'), 'Re: café Bcc: x');
console.log('gmail ok');
