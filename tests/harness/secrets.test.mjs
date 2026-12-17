import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findSecrets } from '../../scripts/check-secrets.mjs';

// 검사기 자신이 걸리지 않도록 가짜 값은 조각을 이어 만든다.
const row = text => ({ file: 'a.ts', line: 1, text });
const fakes = [
  '-----BEGIN RSA ' + 'PRIVATE KEY-----',
  'key = "AKIA' + 'ABCDEFGHIJKLMNOP"',
  'token: gh' + 'p_' + 'a'.repeat(36),
  'url = "https://discord.com/api/' + 'webhooks/123456/abc-DEF"',
  'ANTHROPIC=sk-' + 'ant-' + 'x'.repeat(40),
];

test('비밀 값 형식을 잡는다', () => {
  for (const text of fakes) assert.equal(findSecrets([row(text)]).length, 1, text);
});

test('평범한 줄과 허용 표시 줄은 넘긴다', () => {
  assert.deepEqual(findSecrets([row('const key = process.env.API_KEY;'), row('sk-short'), row(fakes[1] + ' // secret-scan:allow')]), []);
});
