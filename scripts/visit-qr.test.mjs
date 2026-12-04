import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visitPathFromQr } from '../src/lib/visit-qr.ts';

const origin = 'https://khamsa.example';
const token = 'provider-qr-token-1234567890';

test('scanned provider URLs keep the QR token when opening the visit page', () => {
  assert.equal(
    visitPathFromQr(`${origin}/visit/biz_five_beans?qr=${token}`, origin),
    `/visit/biz_five_beans?qr=${token}`,
  );
  assert.equal(visitPathFromQr(`/visit/biz_five_beans/?qr=${token}`, origin), `/visit/biz_five_beans?qr=${token}`);
});

test('scanning rejects external links, customer codes, and missing or ambiguous QR tokens', () => {
  for (const value of [
    `https://other.example/visit/biz_five_beans?qr=${token}`,
    `javascript:alert(1)`,
    `${origin}/businesses/five-beans-coffee`,
    `${origin}/visit/biz_five_beans`,
    `${origin}/visit/biz_five_beans?qr=short`,
    `${origin}/visit/biz_five_beans?qr=${token}&qr=another-token-123456`,
    `https://someone@khamsa.example/visit/biz_five_beans?qr=${token}`,
    `${origin}/visit/biz_five_beans?qr=${token}#fragment`,
    'SARAFB01',
  ]) {
    assert.throws(() => visitPathFromQr(value, origin));
  }
});
