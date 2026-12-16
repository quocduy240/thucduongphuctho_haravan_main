export function buildContextualZaloUrl(
  articleTitle: string,
  customPrompt?: string
): string {
  const message =
    customPrompt ||
    `Chào Thực Dưỡng Phúc Thọ, mình đang xem bài "${articleTitle}" và muốn tư vấn khẩu phần + bộ sản phẩm phù hợp (kèm lịch nhắc đặt lại sau 25–30 ngày).`;
  return `https://zalo.me/0767518592?text=${encodeURIComponent(message)}`;
}
