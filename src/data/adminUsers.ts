import type { AdminAuthMethod, AdminRole, AdminUser } from '../types/commerce';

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
  };
}

/**
 * Initial RBAC admin directory.
 * Passwords for store managers are stored strictly as salted PBKDF2-SHA256 (100,000 iterations)
 * one-way cryptographic hashes — zero plaintext passwords exist in source code.
 */
export const INITIAL_ADMIN_USERS: AdminUserRecord[] = [
  {
    id: 1,
    full_name: 'SuperAdmin',
    role: 'superadmin',
    role_label: 'SuperAdmin (Toàn quyền hệ thống)',
    email: SUPERADMIN_EMAIL,
    phone: null,
    auth_method: 'google' as AdminAuthMethod,
    password_hash: null,
    is_active: 1,
    avatar_url: null,
    created_at: '2026-01-01T00:00:00Z',
    last_login_at: null,
  },
  {
    id: 2,
    full_name: 'Mrs.Tran',
    role: 'owner',
    role_label: 'Chủ Cửa Hàng (Owner)',
    email: 'cherry05tran@gmail.com',
    phone: '0767518592',
    auth_method: 'password' as AdminAuthMethod,
    password_hash:
      'pbkdf2:32e73a6c544890a598bbb74ac5a2790b:151bfda0920975da0adc112fbeb6147c6686243f159a9d9ebba986be78f5127f',
    is_active: 1,
    avatar_url: null,
    created_at: '2026-01-01T00:00:00Z',
    last_login_at: null,
  },
  {
    id: 3,
    full_name: 'Mrs.Dung',
    role: 'owner',
    role_label: 'Chủ Cửa Hàng (Owner)',
    email: 'thucduonghiendaiphuctho@gmail.com',
    phone: '0858816070',
    auth_method: 'password' as AdminAuthMethod,
    password_hash:
      'pbkdf2:16d0465b7e93e1c9a263f9a53abf69d6:76ace42f8b2aaa8429db2d2a9ded91b38f9e879e4768e2c46a10fd0d11e44511',
    is_active: 1,
    avatar_url: null,
    created_at: '2026-01-01T00:00:00Z',
    last_login_at: null,
  },
  {
    id: 4,
    full_name: 'Admin Dung',
    role: 'admin',
    role_label: 'Admin (Quản lý cửa hàng)',
    email: 'dunglnt68@gmail.com',
    phone: null,
    auth_method: 'google' as AdminAuthMethod,
    password_hash: null,
    is_active: 1,
    avatar_url: null,
    created_at: '2026-01-01T00:00:00Z',
    last_login_at: null,
  },
];
