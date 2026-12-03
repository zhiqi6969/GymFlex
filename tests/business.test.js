const {test} = require('node:test');
const assert = require('node:assert/strict');
const {centsToSGD,isPositiveId,validEmail,validPassword,makeEventKey} = require('../utils/business');
test('membership pricing is formatted in Singapore dollars', () => {
  assert.equal(centsToSGD(1000), 'S$10.00');
  assert.equal(centsToSGD(5000), 'S$50.00');
  assert.equal(centsToSGD(13500), 'S$135.00');
});
test('plan IDs reject invalid values', () => {
  assert.equal(isPositiveId('1'), true);
  for (const value of ['0', '-3', '1 OR 1=1', '2.5', 'abc', '', '9999999999999999999999']) {
    assert.equal(isPositiveId(value), false, value);
  }
});
test('registration validates email and password shape', () => {
  assert.equal(validEmail('member@example.com'), true);
  assert.equal(validEmail('bad-address'), false);
  assert.equal(validPassword('StrongPass#123'), true);
  assert.equal(validPassword('short'), false);
});
test('audit event keys are distinct', () => {
  assert.notEqual(makeEventKey('test'), makeEventKey('test'));
});
