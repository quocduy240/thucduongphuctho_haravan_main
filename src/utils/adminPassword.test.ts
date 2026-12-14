import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canAdminResetTargetPassword,
  validateAdminPasswordChange,
  validateAdminResetPassword,
} from './adminPassword';

test('validateAdminPasswordChange requires current password when account already has one', () => {
  const res = validateAdminPasswordChange({
    hasExistingPassword: true,
    currentPassword: '',
    newPassword: 'NewPassword123!',
    confirmPassword: 'NewPassword123!',
  });
  assert.equal(res.ok, false);
  assert.match(res.error || '', /mật khẩu hiện tại/i);
});

test('validateAdminPasswordChange allows first-time password setup for Google-only admin', () => {
  const res = validateAdminPasswordChange({
    hasExistingPassword: false,
    currentPassword: '',
    newPassword: 'SuperSecret2026!',
    confirmPassword: 'SuperSecret2026!',
  });
  assert.equal(res.ok, true);
});

test('validateAdminPasswordChange rejects short, overly long, mismatched, or identical passwords', () => {
  assert.equal(
    validateAdminPasswordChange({
      hasExistingPassword: true,
      currentPassword: 'OldPassword123',
      newPassword: 'short',
      confirmPassword: 'short',
    }).ok,
    false
  );

  assert.equal(
    validateAdminPasswordChange({
      hasExistingPassword: true,
      currentPassword: 'OldPassword123',
      newPassword: 'a'.repeat(129),
      confirmPassword: 'a'.repeat(129),
    }).ok,
    false
  );

  assert.equal(
    validateAdminPasswordChange({
      hasExistingPassword: true,
      currentPassword: 'OldPassword123',
      newPassword: 'NewPassword123!',
      confirmPassword: 'DifferentPassword123!',
    }).ok,
    false
  );

  assert.equal(
    validateAdminPasswordChange({
      hasExistingPassword: true,
      currentPassword: 'SamePassword123!',
      newPassword: 'SamePassword123!',
      confirmPassword: 'SamePassword123!',
    }).ok,
    false
  );

  assert.equal(
    validateAdminPasswordChange({
      hasExistingPassword: true,
      currentPassword: 'OldPassword123!',
      newPassword: 'NewPassword456!',
      confirmPassword: 'NewPassword456!',
    }).ok,
    true
  );
});

test('validateAdminResetPassword validates minimum length and confirmation', () => {
  assert.equal(validateAdminResetPassword({ newPassword: '1234567' }).ok, false);
  assert.equal(
    validateAdminResetPassword({ newPassword: 'ValidPass123', confirmPassword: 'Mismatch123' }).ok,
    false
  );
  assert.equal(
    validateAdminResetPassword({ newPassword: 'ValidPass123', confirmPassword: 'ValidPass123' }).ok,
    true
  );
});

test('canAdminResetTargetPassword enforces superadmin protection and RBAC', () => {
  assert.equal(canAdminResetTargetPassword('superadmin', 'superadmin'), true);
  assert.equal(canAdminResetTargetPassword('superadmin', 'admin'), true);
  assert.equal(canAdminResetTargetPassword('superadmin', 'owner'), true);
  assert.equal(canAdminResetTargetPassword('superadmin', 'staff'), true);

  assert.equal(canAdminResetTargetPassword('owner', 'superadmin'), false);
  assert.equal(canAdminResetTargetPassword('admin', 'superadmin'), false);
  assert.equal(canAdminResetTargetPassword('owner', 'admin'), true);
  assert.equal(canAdminResetTargetPassword('admin', 'staff'), true);

  assert.equal(canAdminResetTargetPassword('manager', 'staff'), false);
  assert.equal(canAdminResetTargetPassword('editor', 'staff'), false);
  assert.equal(canAdminResetTargetPassword('staff', 'staff'), false);
});
