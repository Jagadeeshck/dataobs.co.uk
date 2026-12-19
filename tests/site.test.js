'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { validateEnquiry, topicFromQuery } = require('../assets/site.js');

const valid = () => ({
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  organization: 'Analytical Engines Ltd',
  topic: 'product',
  message: 'I would like to talk about observability.',
  company_website: ''
});

const emailWith = (len) => 'a'.repeat(len - '@b.co'.length) + '@b.co';

test('valid input passes with no errors', () => {
  const r = validateEnquiry(valid());
  assert.strictEqual(r.valid, true);
  assert.deepStrictEqual(r.errors, {});
});

test('empty, missing and whitespace-only fields are rejected', () => {
  for (const input of [{}, undefined, null]) {
    const r = validateEnquiry(input);
    assert.strictEqual(r.valid, false);
    for (const f of ['name', 'email', 'organization', 'topic', 'message']) {
      assert.ok(r.errors[f], `${f} should have an error`);
    }
  }
  const r = validateEnquiry({ ...valid(), name: '   ', organization: '  ', message: '    ' });
  assert.ok(r.errors.name && r.errors.organization && r.errors.message);
});

test('malformed emails are rejected', () => {
  for (const email of ['plain', 'a@b', '@b.co', 'a@.co', 'a b@c.co', 'a@@b.co', 'a@b c.co']) {
    const r = validateEnquiry({ ...valid(), email });
    assert.ok(r.errors.email, `expected error for ${email}`);
    assert.strictEqual(r.valid, false);
  }
  assert.strictEqual(validateEnquiry({ ...valid(), email: ' ada@example.com ' }).valid, true);
});

test('name length limit is 100', () => {
  assert.strictEqual(validateEnquiry({ ...valid(), name: 'n'.repeat(100) }).errors.name, undefined);
  assert.ok(validateEnquiry({ ...valid(), name: 'n'.repeat(101) }).errors.name);
});

test('email length limit is 254', () => {
  assert.strictEqual(validateEnquiry({ ...valid(), email: emailWith(254) }).errors.email, undefined);
  assert.ok(validateEnquiry({ ...valid(), email: emailWith(255) }).errors.email);
});

test('organization length limit is 150', () => {
  assert.strictEqual(validateEnquiry({ ...valid(), organization: 'o'.repeat(150) }).errors.organization, undefined);
  assert.ok(validateEnquiry({ ...valid(), organization: 'o'.repeat(151) }).errors.organization);
});

test('message length must be 10 to 3000', () => {
  assert.ok(validateEnquiry({ ...valid(), message: 'm'.repeat(9) }).errors.message);
  assert.strictEqual(validateEnquiry({ ...valid(), message: 'm'.repeat(10) }).errors.message, undefined);
  assert.strictEqual(validateEnquiry({ ...valid(), message: 'm'.repeat(3000) }).errors.message, undefined);
  assert.ok(validateEnquiry({ ...valid(), message: 'm'.repeat(3001) }).errors.message);
});

test('filled honeypot makes input invalid', () => {
  const r = validateEnquiry({ ...valid(), company_website: 'http://spam.example' });
  assert.strictEqual(r.valid, false);
  assert.ok(r.errors.company_website);
});

test('invalid topic is rejected; all valid topics accepted', () => {
  assert.ok(validateEnquiry({ ...valid(), topic: 'bogus' }).errors.topic);
  assert.ok(validateEnquiry({ ...valid(), topic: '' }).errors.topic);
  for (const topic of ['product', 'elasticsearch', 'observability', 'other']) {
    assert.strictEqual(validateEnquiry({ ...valid(), topic }).valid, true);
  }
});

test('topicFromQuery returns valid topics', () => {
  assert.strictEqual(topicFromQuery('?topic=product'), 'product');
  assert.strictEqual(topicFromQuery('?topic=elasticsearch'), 'elasticsearch');
  assert.strictEqual(topicFromQuery('?topic=observability'), 'observability');
  assert.strictEqual(topicFromQuery('?topic=other'), 'other');
  assert.strictEqual(topicFromQuery('?x=1&topic=Product'), 'product');
});

test('topicFromQuery falls back to other for unknown or missing topic', () => {
  for (const q of ['?topic=bogus', '?topic=', '', '?x=1', undefined, null]) {
    assert.strictEqual(topicFromQuery(q), 'other', `query ${q}`);
  }
});
