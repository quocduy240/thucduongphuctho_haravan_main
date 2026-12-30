import type { AdminRole, AdminUser } from '../types/commerce';

export interface AdminUserRecord extends AdminUser {
  password_hash: string | null;
}

export const SUPERADMIN_EMAIL = 'duyweb5@gmail.com';

export type AdminModuleKey =
  | 'dashboard'
  | 'pos'
  | 'products'
  | 'collections'
  | 'orders'
  | 'inventory'
  | 'promotions'
  | 'crm'
  | 'cms'
  | 'library'
  | 'quick-qa'
  | 'theme-scheduler'
  | 'kiotviet'
  | 'omnichannel'
  | 'settings';

/**
 * Normalizes Vietnamese phone numbers for consistent Email-or-Phone admin lookup.
 * Examples: "0767.518.592", "0767 518 592", "+84767518592" -> "0767518592"
 */
export function normalizeVnPhone(raw: string | null | undefined): string {
  if (!raw) return '';
  let digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+84')) {
    digits = '0' + digits.slice(3);
  } else if (digits.startsWith('84') && digits.length >= 11) {
    digits = '0' + digits.slice(2);
  }
  return digits.replace(/\D/g, '');
}

export function getRoleLabel(role: AdminRole): string {
  switch (role) {
    case 'superadmin':
      return 'SuperAdmin (Toàn quyền hệ thống)';
    case 'owner':
      return 'Chủ Cửa Hàng (Owner)';
    case 'manager':
      return 'Quản Lý Vận Hành (Manager)';
    case 'editor':
      return 'Biên Tập Nội Dung (Editor)';
    case 'staff':
      return 'Nhân Viên POS & Đơn Hàng (Staff)';
    case 'admin':
    default:
      return 'Admin (Quản lý cửa hàng)';
  }
}

export function isFullPrivilegedRole(role: AdminRole): boolean {
  return role === 'superadmin' || role === 'owner' || role === 'admin';
}

export function canAccessAdminModule(role: AdminRole, moduleKey: AdminModuleKey): boolean {
  if (role === 'superadmin' || role === 'owner' || role === 'admin') {
    return true;
  }
  if (role === 'manager') {
    return moduleKey !== 'settings';
  }
  if (role === 'editor') {
    return (
      moduleKey === 'dashboard' ||
      moduleKey === 'products' ||
      moduleKey === 'collections' ||
      moduleKey === 'cms' ||
      moduleKey === 'library' ||
      moduleKey === 'quick-qa' ||
      moduleKey === 'theme-scheduler' ||
      moduleKey === 'omnichannel'
    );
  }
  if (role === 'staff') {
    return (
      moduleKey === 'dashboard' ||
      moduleKey === 'pos' ||
      moduleKey === 'orders' ||
      moduleKey === 'inventory' ||
      moduleKey === 'crm' ||
      moduleKey === 'omnichannel'
    );
  }
  return false;
}

export function sanitizeAdminUser(record: AdminUserRecord): AdminUser {
  return {
    id: record.id,
    full_name: record.full_name,
    role: record.role,
    role_label: record.role_label || getRoleLabel(record.role),
    email: record.email,
    phone: record.phone,
    auth_method: record.auth_method,
    is_active: record.is_active,
    avatar_url: record.avatar_url ?? null,
    created_at: record.created_at,
    last_login_at: record.last_login_at ?? null,
    has_password: Boolean(record.password_hash),
  };
}
