import React, { useEffect, useState } from 'react';
import { KeyRound, Eye, EyeOff, X, ShieldCheck, AlertCircle } from 'lucide-react';
import type { AdminUser } from '../../types/commerce';
import { PhucThoApi } from '../../services/api';
import {
  MIN_ADMIN_PASSWORD_LENGTH,
  validateAdminPasswordChange,
  validateAdminResetPassword,
} from '../../utils/adminPassword';

interface ChangePasswordModalProps {
  open: boolean;
  mode: 'self' | 'admin-reset';
  adminToken: string;
  targetUser: AdminUser;
  onClose: () => void;
  onSuccess: (message: string, updatedAdmin?: AdminUser) => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  open,
  mode,
  adminToken,
  targetUser,
  onClose,
  onSuccess,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSelfMode = mode === 'self';
  // If self-service and account already has a password (default true when undefined), require current password.
  const requiresCurrentPassword = isSelfMode && targetUser.has_password !== false;

  useEffect(() => {
    if (open) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      setError(null);
      setSubmitting(false);
    }
  }, [open, targetUser.id, mode]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isSelfMode) {
      const check = validateAdminPasswordChange({
        hasExistingPassword: requiresCurrentPassword,
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (!check.ok) {
        setError(check.error || 'Thông tin mật khẩu chưa hợp lệ.');
        return;
      }

      setSubmitting(true);
      try {
        const res = await PhucThoApi.changeAdminPassword(adminToken, {
          current_password: requiresCurrentPassword ? currentPassword : '',
          new_password: newPassword,
          confirm_password: confirmPassword,
        });
        onSuccess(
          res.message ||
            (requiresCurrentPassword
              ? 'Đổi mật khẩu thành công.'
              : 'Thiết lập mật khẩu đăng nhập thành công.'),
          res.admin
        );
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không thể đổi mật khẩu. Vui lòng thử lại.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const resetCheck = validateAdminResetPassword({
      newPassword,
      confirmPassword,
    });
    if (!resetCheck.ok) {
      setError(resetCheck.error || 'Mật khẩu mới chưa hợp lệ.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await PhucThoApi.updateAdminUser(adminToken, targetUser.id, {
        password: newPassword,
      });
      onSuccess(
        `Đã cập nhật mật khẩu mới cho tài khoản ${targetUser.full_name} (${targetUser.email}).`,
        res.user
      );
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể cập nhật mật khẩu cho tài khoản này.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const title = isSelfMode
    ? requiresCurrentPassword
      ? 'Đổi mật khẩu quản trị'
      : 'Thiết lập mật khẩu đăng nhập'
    : 'Đổi mật khẩu tài khoản quản trị';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white border border-[#E5E2DC] shadow-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#1E4D3B] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <KeyRound className="w-4 h-4 shrink-0 text-[#F2D59B]" />
            <h2
              id="change-password-modal-title"
              className="text-sm font-bold tracking-tight truncate"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Đóng hộp thoại đổi mật khẩu"
            className="p-1 text-white/80 hover:text-white cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div className="p-3 bg-[#FAF7F2] border border-[#E5E2DC] space-y-0.5">
            <p className="font-bold text-[#2C2A26]">{targetUser.full_name}</p>
            <p className="text-[11px] text-[#57534E]">
              {targetUser.email} · <span className="font-semibold text-[#1E4D3B]">{targetUser.role_label}</span>
            </p>
            {isSelfMode && !requiresCurrentPassword && (
              <p className="text-[11px] text-[#2D4A3E] pt-1">
                Tài khoản của bạn đang đăng nhập bằng Google và chưa có mật khẩu riêng. Sau khi thiết lập, bạn có thể đăng nhập bằng cả Google lẫn Email + Mật khẩu.
              </p>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs font-medium flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {requiresCurrentPassword && (
            <div>
              <label
                htmlFor="admin-current-password"
                className="block font-semibold text-[#2C2A26] mb-1.5"
              >
                Mật khẩu hiện tại *
              </label>
              <div className="relative">
                <input
                  id="admin-current-password"
                  type={showCurrent ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Nhập mật khẩu đang sử dụng"
                  className="w-full h-10 pl-3 pr-10 border border-[#D8D3C8] bg-white text-[#2C2A26] focus:outline-none focus:border-[#1E4D3B]"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  aria-label={showCurrent ? 'Ẩn mật khẩu hiện tại' : 'Hiện mật khẩu hiện tại'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B665F] hover:text-[#2C2A26] cursor-pointer"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="admin-new-password"
              className="block font-semibold text-[#2C2A26] mb-1.5"
            >
              Mật khẩu mới *
            </label>
            <div className="relative">
              <input
                id="admin-new-password"
                type={showNew ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={MIN_ADMIN_PASSWORD_LENGTH}
                maxLength={128}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={`Tối thiểu ${MIN_ADMIN_PASSWORD_LENGTH} ký tự`}
                className="w-full h-10 pl-3 pr-10 border border-[#D8D3C8] bg-white text-[#2C2A26] focus:outline-none focus:border-[#1E4D3B]"
              />
              <button
                type="button"
                onClick={() => setShowNew((prev) => !prev)}
                aria-label={showNew ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B665F] hover:text-[#2C2A26] cursor-pointer"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-[#6B665F] mt-1">
              Tối thiểu {MIN_ADMIN_PASSWORD_LENGTH} ký tự, nên kết hợp chữ hoa, chữ thường và chữ số.
            </p>
          </div>

          <div>
            <label
              htmlFor="admin-confirm-password"
              className="block font-semibold text-[#2C2A26] mb-1.5"
            >
              Xác nhận mật khẩu mới *
            </label>
            <div className="relative">
              <input
                id="admin-confirm-password"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={MIN_ADMIN_PASSWORD_LENGTH}
                maxLength={128}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                className="w-full h-10 pl-3 pr-10 border border-[#D8D3C8] bg-white text-[#2C2A26] focus:outline-none focus:border-[#1E4D3B]"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Ẩn xác nhận mật khẩu' : 'Hiện xác nhận mật khẩu'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B665F] hover:text-[#2C2A26] cursor-pointer"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E2DC]">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 border border-[#D8D3C8] text-[#2C2A26] font-semibold hover:bg-[#FAF7F2] cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1E4D3B] hover:bg-[#163A2C] text-white font-bold cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{submitting ? 'Đang lưu...' : 'Lưu mật khẩu mới'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
