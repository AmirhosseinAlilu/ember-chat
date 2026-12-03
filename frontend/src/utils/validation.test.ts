import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateName,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
  calculatePasswordStrength,
  mapLaravel422Errors,
  createSimulatedLaravel422Response,
} from './validation';

test('validateName enforces required and minimum 3 characters', () => {
  assert.notEqual(validateName(''), null);
  assert.notEqual(validateName('Al'), null);
  assert.equal(validateName('Amirhossein Aliloo'), null);
});

test('validateEmail returns exact English error message on invalid format', () => {
  assert.equal(
    validateEmail('invalid-email'),
    'Please enter a valid email address.'
  );
  assert.equal(validateEmail('amir@emberchat.dev'), null);
});

test('calculatePasswordStrength returns levels 1 to 4 with Cyber-Glass palette colors #EF4444, #6366F1, #8B5CF6, and #10B981', () => {
  const empty = calculatePasswordStrength('');
  assert.equal(empty.score, 0);

  const weak = calculatePasswordStrength('short');
  assert.equal(weak.score, 1);
  assert.equal(weak.label, 'Weak');
  assert.equal(weak.colorHex, '#EF4444');

  const fair = calculatePasswordStrength('abcdefgh1');
  assert.equal(fair.score, 2);
  assert.equal(fair.label, 'Fair');
  assert.equal(fair.colorHex, '#6366F1');

  const good = calculatePasswordStrength('Abcdefgh1');
  assert.equal(good.score, 3);
  assert.equal(good.label, 'Good');
  assert.equal(good.colorHex, '#8B5CF6');

  const strong = calculatePasswordStrength('Abcdefgh1!@#');
  assert.equal(strong.score, 4);
  assert.equal(strong.label, 'Strong');
  assert.equal(strong.colorHex, '#10B981');
  assert.equal(strong.isStrong, true);
});

test('validatePasswordConfirmation checks exact match', () => {
  assert.notEqual(
    validatePasswordConfirmation('Secret123!', 'Secret123'),
    null
  );
  assert.equal(
    validatePasswordConfirmation('Secret123!', 'Secret123!'),
    null
  );
});

test('mapLaravel422Errors extracts first field error message from Laravel 422 payload', () => {
  const sample422 = createSimulatedLaravel422Response('register', 'sarah@emberchat.dev');
  const mapped = mapLaravel422Errors(sample422);
  assert.equal(typeof mapped.email, 'string');
  assert.equal(mapped.email.includes('sarah@emberchat.dev'), true);
});
