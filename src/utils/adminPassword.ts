import { isFullPrivilegedRole } from '../data/adminUsers';
import type { AdminRole } from '../types/commerce';

export const MIN_ADMIN_PASSWORD_LENGTH = 8;
export const MAX_ADMIN_PASSWORD_LENGTH = 128;

export interface PasswordValidationResult {
  ok: boolean;
  error?: string;
}

export function validateAdminPasswordChange(input: {
  hasExistingPassword: boolean;
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}): PasswordValidationResult {
  const currentPassword = typeof input.currentPassword === 'string' ? input.currentPassword : '';
  const newPassword = typeof input.newPassword === 'string' ? input.newPassword : '';
  const hasConfirm = input.confirmPassword !== undefined;
  const confirmPassword = typeof input.confirmPassword === 'string' ? input.confirmPassword : '';

  if (input.hasExistingPassword && !currentPassword) {
    return { ok: false, error: 'Vui lòng nhập mật khẩu hiện tại.' };
  }

  if (!newPassword || newPassword.length < MIN_ADMIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `Mật khẩu mới phải có ít nhất ${MIN_ADMIN_PASSWORD_LENGTH} ký tự.`,
    };
  }

  if (newPassword.length > MAX_ADMIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `Mật khẩu mới không được vượt quá ${MAX_ADMIN_PASSWORD_LENGTH} ký tự.`,
    };
  }

  if (hasConfirm && confirmPassword !== newPassword) {
    return { ok: false, error: 'Xác nhận mật khẩu mới không khớp.' };
  }

  if (input.hasExistingPassword && currentPassword === newPassword) {
    return { ok: false, error: 'Mật khẩu mới phải khác mật khẩu hiện tại.' };
  }

  return { ok: true };
}

export function validateAdminResetPassword(input: {
  newPassword?: string;
  confirmPassword?: string;
}): PasswordValidationResult {
  const newPassword = typeof input.newPassword === 'string' ? input.newPassword : '';
  const hasConfirm = input.confirmPassword !== undefined;
  const confirmPassword = typeof input.confirmPassword === 'string' ? input.confirmPassword : '';

  if (!newPassword || newPassword.length < MIN_ADMIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `Mật khẩu mới phải có ít nhất ${MIN_ADMIN_PASSWORD_LENGTH} ký tự.`,
    };
  }

  if (newPassword.length > MAX_ADMIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `Mật khẩu mới không được vượt quá ${MAX_ADMIN_PASSWORD_LENGTH} ký tự.`,
    };
  }

  if (hasConfirm && confirmPassword !== newPassword) {
    return { ok: false, error: 'Xác nhận mật khẩu mới không khớp.' };
  }

  return { ok: true };
}

/**
 * Checks whether an authenticated admin (actor) is permitted to reset/change
 * the password of another admin account (target) via PATCH /api/admin/users/:id.
 *
 * Rules:
 * - Only a `superadmin` may change a `superadmin`'s password.
 * - Full-privileged roles (`superadmin`, `owner`, `admin`) may reset passwords
 *   for any non-superadmin account.
 */
export function canAdminResetTargetPassword(
  actorRole: AdminRole,
  targetRole: AdminRole
): boolean {
  if (!isFullPrivilegedRole(actorRole)) {
    return false;
  }
  if (targetRole === 'superadmin') {
    return actorRole === 'superadmin';
  }
  return true;
}
