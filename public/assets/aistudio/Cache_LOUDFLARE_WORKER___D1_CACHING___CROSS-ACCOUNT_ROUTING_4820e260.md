# TECHNICAL SPECIFICATION: CLOUDFLARE WORKER + D1 CACHING & CROSS-ACCOUNT ROUTING

## 1. Mục tiêu dự án (Objective)
Triển khai hệ thống API / Web backend sử dụng **Cloudflare Workers** và **Cloudflare D1 (SQLite)** với 2 yêu cầu cốt lõi:
1. **Tối ưu hiệu năng & giảm chi phí đọc D1:** Áp dụng cơ chế **Multi-Layer Caching** (`caches.default` + `Cache-Control` + tùy chọn `KV`) và tối ưu truy vấn SQL để giảm tối thiểu số lượt `rows_read` trên D1, giúp trang tải nhanh nhất có thể.
2. **Kiến trúc Cross-Account Domain (nếu có):** Hỗ trợ nhận diện và phản hồi đúng khi Domain nằm ở Cloudflare Account A trỏ CNAME (Proxied) hoặc Custom Hostname về Worker ở Cloudflare Account B.

---

## 2. Stack công nghệ & Cấu hình (`wrangler.toml`)
- **Runtime:** Cloudflare Workers (ES Modules format).
- **Database:** Cloudflare D1 (`DB` binding).
- **Cache Tier 1 (Mặc định):** Cloudflare Cache API (`caches.default`).
- **Cache Tier 2 (Tùy chọn cho dữ liệu cấu hình/global):** Cloudflare KV (`CACHE_KV` binding).
- **Placement:** Bật `smart` placement để Worker tự chạy gần D1 database nhất, giảm độ trễ mạng.

Cấu hình mẫu cho `wrangler.toml`:
```toml
name = "d1-cached-worker"
main = "src/index.js"
compatibility_date = "2024-12-01"

[placement]
mode = "smart"

[[d1_databases]]
binding = "DB"
database_name = "app_db"
database_id = "<DATABASE_ID>"

# Bỏ comment nếu sử dụng tầng KV Cache cho config/menu dùng chung
# [[kv_namespaces]]
# binding = "CACHE_KV"
# id = "<KV_ID>"