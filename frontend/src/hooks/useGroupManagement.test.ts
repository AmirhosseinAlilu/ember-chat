import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateGroupSettings,
  changeMemberRoleInList,
  removeMemberFromList,
  filterCandidateUsersForGroup,
  ORGANIZATION_DIRECTORY_USERS,
} from './useGroupManagement';

test('validateGroupSettings enforces required name and description lengths', () => {
  const invalid = validateGroupSettings({ name: 'Ab', description: 'Short' });
  assert.notEqual(invalid.name, undefined);
  assert.notEqual(invalid.description, undefined);

  const valid = validateGroupSettings({
    name: 'Laravel Reverb Architecture Guild',
    description: 'Coordinating WebSocket architecture and database query optimization.',
  });
  assert.deepEqual(valid, {});
});

test('changeMemberRoleInList promotes member to admin and demotes admin to member', () => {
  const sample = ORGANIZATION_DIRECTORY_USERS.slice(0, 3);
  const promoted = changeMemberRoleInList(sample, 'u-marcus', 'admin');
  assert.equal(promoted.find((m) => m.id === 'u-marcus')?.role, 'admin');

  const demoted = changeMemberRoleInList(promoted, 'u-marcus', 'member');
  assert.equal(demoted.find((m) => m.id === 'u-marcus')?.role, 'member');
});

test('removeMemberFromList removes the target user id cleanly', () => {
  const sample = ORGANIZATION_DIRECTORY_USERS.slice(0, 4);
  const afterRemoval = removeMemberFromList(sample, 'u-elena');
  assert.equal(afterRemoval.length, 3);
  assert.equal(afterRemoval.some((m) => m.id === 'u-elena'), false);
});

test('filterCandidateUsersForGroup excludes existing group members and matches search query', () => {
  const existing = ORGANIZATION_DIRECTORY_USERS.slice(0, 4);
  const allCandidates = filterCandidateUsersForGroup(
    ORGANIZATION_DIRECTORY_USERS,
    existing,
    ''
  );
  assert.equal(allCandidates.some((c) => c.id === 'me'), false);
  assert.equal(allCandidates.some((c) => c.id === 'u-liam'), true);

  const searched = filterCandidateUsersForGroup(
    ORGANIZATION_DIRECTORY_USERS,
    existing,
    'Liam'
  );
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, 'u-liam');
});
