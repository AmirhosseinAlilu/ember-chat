import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCENT_COLOR_OPTIONS,
  extractInitials,
  generateDynamicAvatarSvgDataUri,
  validateProfileUpdate,
  validatePasswordUpdate,
  mapSanctumProfile422Errors,
} from './useUserProfile';

test('ACCENT_COLOR_OPTIONS contains exact 5 curated Midnight Slate & Cyber Neon swatches', () => {
  const hexes = ACCENT_COLOR_OPTIONS.map((o) => o.hex);
  assert.deepEqual(hexes, [
    '#3B82F6',
    '#10B981',
    '#F59E0B',
    '#8B5CF6',
    '#F43F5E',
  ]);
});

test('extractInitials extracts two-character uppercase initials from names', () => {
  assert.equal(extractInitials('Amirhossein Aliloo'), 'AA');
  assert.equal(extractInitials('Amirhossein Aliloo (Staff Architect)'), 'AA');
  assert.equal(extractInitials('Sarah Jenkins'), 'SJ');
  assert.equal(extractInitials('Marcus'), 'MA');
});

test('generateDynamicAvatarSvgDataUri embeds initials and chosen accent color hex', () => {
  const uri = generateDynamicAvatarSvgDataUri('Amirhossein Aliloo', '#F43F5E');
  assert.equal(uri.startsWith('data:image/svg+xml;utf8,'), true);
  assert.equal(decodeURIComponent(uri).includes('#F43F5E'), true);
  assert.equal(decodeURIComponent(uri).includes('AA'), true);
});

test('validateProfileUpdate validates name and bio boundaries', () => {
  const invalidEmpty = validateProfileUpdate({ name: '  ', bio: '' });
  assert.notEqual(invalidEmpty.name, undefined);
  assert.notEqual(invalidEmpty.bio, undefined);

  const valid = validateProfileUpdate({
    name: 'Amirhossein Aliloo',
    bio: 'Building real-time messaging apps',
  });
  assert.deepEqual(valid, {});
});

test('validatePasswordUpdate checks current_password, min 8 length, and confirmation match', () => {
  const mismatch = validatePasswordUpdate({
    current_password: 'OldPassword1!',
    password: 'NewPassword123!',
    password_confirmation: 'WrongConfirm',
  });
  assert.equal(
    mismatch.password_confirmation,
    'New password confirmation does not match.'
  );

  const valid = validatePasswordUpdate({
    current_password: 'OldPassword1!',
    password: 'NewPassword123!',
    password_confirmation: 'NewPassword123!',
  });
  assert.deepEqual(valid, {});
});

test('mapSanctumProfile422Errors extracts first error per field from Laravel 422 response', () => {
  const mapped = mapSanctumProfile422Errors({
    message: 'Unprocessable Entity',
    errors: {
      name: ['Name is already taken.'],
      current_password: ['Current password is incorrect.'],
    },
  });
  assert.equal(mapped.name, 'Name is already taken.');
  assert.equal(mapped.current_password, 'Current password is incorrect.');
});
