import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { dispatchEvent, type NotificationDbLike } from './dispatch';

interface FakeChannel {
  channel: 'telegram' | 'email' | 'zalo_oa';
  is_enabled: number;
  config_json: string;
  secret: string | null;
  events_json: string;
  last_test_at: string | null;
  last_status: string | null;
  last_error: string | null;
  updated_at: string;
}

interface FakeLog {
  id: number;
  event: string;
  channel: string;
  ref_id: string;
  status: string;
  attempts: number;
  error: string | null;
  payload_text: string;
}

function createFakeNotificationDb(channels: FakeChannel[]) {
  const logs: FakeLog[] = [];
  const db: NotificationDbLike = {
    prepare(query: string) {
      const bound: unknown[] = [];
      const stmt = {
        bind(...values: unknown[]) {
          bound.push(...values);
          return stmt;
        },
        async first<T>() {
          return null as T | null;
        },
        async all<T>() {
          if (query.includes('FROM notification_channels')) {
            return {
              results: channels.filter((c) => c.is_enabled === 1) as unknown as T[],
            };
          }
          return { results: [] as T[] };
        },
        async run() {
          if (query.includes('INSERT OR IGNORE INTO notification_log')) {
            const isNone = query.includes("'none'");
            const event = String(bound[0]);
            const channel = isNone ? 'none' : String(bound[1]);
            const refId = isNone ? String(bound[1]) : String(bound[2]);
            const exists = logs.some(
              (l) => l.event === event && l.channel === channel && l.ref_id === refId
            );
            if (exists) return { success: true, meta: { changes: 0 } };
            logs.push({
              id: logs.length + 1,
              event,
              channel,
              ref_id: refId,
              status: isNone ? 'skipped' : 'pending',
              attempts: 0,
              error: isNone ? String(bound[2]) : null,
              payload_text: String(bound[3] ?? ''),
            });
            return { success: true, meta: { changes: 1, last_row_id: logs.length } };
          }
          if (query.includes('UPDATE notification_log')) {
            const [status, error, event, channel, refId] = bound;
            const target = logs.find(
              (l) => l.event === event && l.channel === channel && l.ref_id === refId
            );
            if (target) {
              target.status = String(status);
              target.attempts += 1;
              target.error = error === null ? null : String(error);
            }
            return { success: true, meta: { changes: target ? 1 : 0 } };
          }
          return { success: true, meta: { changes: 0 } };
        },
      };
      return stmt;
    },
  };
  return { db, logs };
}

describe('notifications/dispatch', () => {
  it('ghi nhận skipped khi chưa bật kênh nào cho order_created', async () => {
    const { db, logs } = createFakeNotificationDb([]);
    const res = await dispatchEvent(
      { DB: db },
      'order_created',
      'PT20260001',
      'Nội dung đơn mới',
      'Subject'
    );
    assert.equal(res[0]?.status, 'skipped');
    assert.equal(logs.length, 1);
    assert.equal(logs[0]?.status, 'skipped');
  });

  it('gửi đúng kênh đã bật đăng ký event và chống gửi trùng theo (event, channel, ref_id)', async () => {
    const { db, logs } = createFakeNotificationDb([
      {
        channel: 'telegram',
        is_enabled: 1,
        config_json: JSON.stringify({ chat_ids: ['-100123456'] }),
        secret: '12345:ABCDEF',
        events_json: JSON.stringify(['order_created', 'daily_summary']),
        last_test_at: null,
        last_status: null,
        last_error: null,
        updated_at: '2026-12-12 00:00:00',
      },
      {
        channel: 'email',
        is_enabled: 1,
        config_json: JSON.stringify({ recipients: ['shop@gmail.com'] }),
        secret: null,
        events_json: JSON.stringify(['daily_summary']),
        last_test_at: null,
        last_status: null,
        last_error: null,
        updated_at: '2026-12-12 00:00:00',
      },
    ]);

    let callCount = 0;
    const sender = async () => {
      callCount += 1;
      return { status: 'sent' as const, error: null };
    };

    const first = await dispatchEvent(
      { DB: db },
      'order_created',
      'PT20260002',
      'Đơn hàng PT20260002',
      'Subject',
      sender
    );
    assert.equal(first.length, 1);
    assert.equal(first[0]?.channel, 'telegram');
    assert.equal(first[0]?.status, 'sent');
    assert.equal(callCount, 1);
    assert.equal(logs[0]?.status, 'sent');
    assert.equal(logs[0]?.attempts, 1);

    // Gọi lại cùng ref_id → không gửi trùng
    const second = await dispatchEvent(
      { DB: db },
      'order_created',
      'PT20260002',
      'Đơn hàng PT20260002',
      'Subject',
      sender
    );
    assert.equal(second[0]?.status, 'skipped');
    assert.equal(callCount, 1);
  });
});
