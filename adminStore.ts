import { Pool } from 'pg';

export type VipStatus = 'pending' | 'approved' | 'rejected';

export interface VipRequest {
  id: string;
  method: string;
  senderName: string;
  senderPhone: string;
  transactionId: string;
  amount: number;
  screenshot: string | null;
  telegramFileId: string | null;
  status: VipStatus;
  createdAt: string;
  decidedAt: string | null;
}

export interface AdminStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  revenue: number;
  visits: number;
  generations: number;
  persistent: boolean;
  dbConfigured: boolean;
}

// pg warns (and pg v9 changes semantics) when the connection string carries
// sslmode=prefer/require/verify-ca. TLS is configured explicitly via the
// `ssl` option at Pool creation, so strip sslmode/uselibpqcompat from the
// string handed to pg: identical TLS behavior, no warning, and the
// DATABASE_URL environment value itself is left untouched.
function pgConnectionString(url: string | undefined): string {
  let out = String(url ?? '');
  let prev;
  do {
    prev = out;
    out = out.replace(/([?&])(?:sslmode|uselibpqcompat)=[^&]*&?/gi, (_m, p) => (p === '?' ? '?' : ''));
  } while (out !== prev);
  return out.replace(/\?&/, '?').replace(/[?&]$/, '');
}

const memoryRequests = new Map<string, VipRequest>();
const memoryCounters = new Map<string, number>();
let pool: Pool | null = null;
let dbReady = false;
let dbInitPromise: Promise<boolean> | null = null;
let lastDbError: string | null = null;
let lastDbFailAt = 0;
const DB_RETRY_COOLDOWN_MS = 30_000;

export function dbStatus(): { configured: boolean; connected: boolean; lastError: string | null } {
  return { configured: !!process.env.DATABASE_URL, connected: dbReady, lastError: lastDbError };
}

export function hasDatabase(): boolean {
  return !!process.env.DATABASE_URL;
}

let dbMissingWarned = false;
async function initDb(): Promise<boolean> {
  if (!process.env.DATABASE_URL) {
    // QA-35: never fall back to volatile in-memory storage silently.
    if (!dbMissingWarned) {
      dbMissingWarned = true;
      console.error('DEGRADED: DATABASE_URL not set — admin store is IN-MEMORY ONLY, VIP requests/counters are lost on restart/cold start.');
    }
    return false;
  }
  if (dbReady) return true;
  // A failed init must not lock the app into in-memory mode forever:
  // Neon free compute cold-starts can make the first connect fail.
  if (lastDbFailAt && Date.now() - lastDbFailAt < DB_RETRY_COOLDOWN_MS) return false;
  if (!dbInitPromise) {
    dbInitPromise = (async () => {
      try {
        pool = new Pool({
          connectionString: pgConnectionString(process.env.DATABASE_URL),
          ssl: { rejectUnauthorized: false },
          max: 5,
          connectionTimeoutMillis: 20_000,
        });
        pool.on('error', (err: any) => {
          console.error('Admin store: pool error:', err?.code || err?.message || err);
          dbReady = false;
          lastDbError = String(err?.code || 'pool_error');
          lastDbFailAt = Date.now();
        });
        await pool.query(`
          CREATE TABLE IF NOT EXISTS vip_requests (
            id TEXT PRIMARY KEY,
            method TEXT NOT NULL,
            sender_name TEXT NOT NULL,
            sender_phone TEXT NOT NULL,
            transaction_id TEXT NOT NULL,
            amount INTEGER NOT NULL DEFAULT 10000,
            screenshot TEXT,
            telegram_file_id TEXT,
            status TEXT NOT NULL DEFAULT 'pending',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            decided_at TIMESTAMPTZ
          );
          CREATE TABLE IF NOT EXISTS app_counters (
            key TEXT PRIMARY KEY,
            value BIGINT NOT NULL DEFAULT 0
          );
        `);
        dbReady = true;
        lastDbError = null;
        console.log('Admin store: Postgres connected.');
        return true;
      } catch (err: any) {
        // Log/report only the error code, never the connection string.
        lastDbError = String(err?.code || 'connect_failed');
        lastDbFailAt = Date.now();
        console.error('DEGRADED: Admin store Postgres init failed (' + lastDbError + ') — IN-MEMORY fallback active, VIP requests/counters are volatile and lost on restart/cold start. Will retry.');
        try { await pool?.end(); } catch { /* ignore */ }
        pool = null;
        dbReady = false;
        dbInitPromise = null;
        return false;
      }
    })();
  }
  return dbInitPromise;
}

function rowToRequest(r: any): VipRequest {
  return {
    id: r.id,
    method: r.method,
    senderName: r.sender_name,
    senderPhone: r.sender_phone,
    transactionId: r.transaction_id,
    amount: Number(r.amount),
    screenshot: r.screenshot ?? null,
    telegramFileId: r.telegram_file_id ?? null,
    status: r.status,
    createdAt: new Date(r.created_at).toISOString(),
    decidedAt: r.decided_at ? new Date(r.decided_at).toISOString() : null,
  };
}

export async function createVipRequest(input: Omit<VipRequest, 'status' | 'createdAt' | 'decidedAt' | 'telegramFileId'>): Promise<VipRequest> {
  const record: VipRequest = {
    ...input,
    telegramFileId: null,
    status: 'pending',
    createdAt: new Date().toISOString(),
    decidedAt: null,
  };
  if (await initDb() && pool) {
    const { rows } = await pool.query(
      `INSERT INTO vip_requests (id, method, sender_name, sender_phone, transaction_id, amount, screenshot)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [record.id, record.method, record.senderName, record.senderPhone, record.transactionId, record.amount, record.screenshot],
    );
    return rowToRequest(rows[0]);
  }
  console.error('DEGRADED: VIP request stored in IN-MEMORY fallback only (DB disconnected) — it will be lost on restart/cold start:', record.id);
  memoryRequests.set(record.id, record);
  return record;
}

export async function setTelegramFileId(id: string, fileId: string): Promise<void> {
  try {
    if (await initDb() && pool) {
      await pool.query('UPDATE vip_requests SET telegram_file_id=$2 WHERE id=$1', [id, fileId]);
      return;
    }
  } catch { /* best effort */ }
  const r = memoryRequests.get(id);
  if (r) r.telegramFileId = fileId;
}

export async function listVipRequests(status?: string): Promise<VipRequest[]> {
  if (await initDb() && pool) {
    const { rows } = status
      ? await pool.query('SELECT id, method, sender_name, sender_phone, transaction_id, amount, NULL AS screenshot, telegram_file_id, status, created_at, decided_at FROM vip_requests WHERE status=$1 ORDER BY created_at DESC LIMIT 200', [status])
      : await pool.query('SELECT id, method, sender_name, sender_phone, transaction_id, amount, NULL AS screenshot, telegram_file_id, status, created_at, decided_at FROM vip_requests ORDER BY created_at DESC LIMIT 200');
    return rows.map(rowToRequest);
  }
  return [...memoryRequests.values()]
    .filter((r) => !status || r.status === status)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 200)
    .map((r) => ({ ...r, screenshot: null }));
}

export async function getVipRequest(id: string): Promise<VipRequest | null> {
  if (await initDb() && pool) {
    const { rows } = await pool.query('SELECT * FROM vip_requests WHERE id=$1', [id]);
    return rows[0] ? rowToRequest(rows[0]) : null;
  }
  return memoryRequests.get(id) ?? null;
}

export async function decideVipRequest(id: string, status: 'approved' | 'rejected'): Promise<VipRequest | null> {
  if (await initDb() && pool) {
    const { rows } = await pool.query(
      `UPDATE vip_requests SET status=$2, decided_at=NOW() WHERE id=$1 AND status='pending' RETURNING *`,
      [id, status],
    );
    if (rows[0]) return rowToRequest(rows[0]);
    return getVipRequest(id); // exists but not pending, or null
  }
  const r = memoryRequests.get(id);
  if (!r) return null;
  if (r.status === 'pending') {
    r.status = status;
    r.decidedAt = new Date().toISOString();
  }
  return r;
}

export async function incrementCounter(key: 'visits' | 'generations'): Promise<void> {
  try {
    if (await initDb() && pool) {
      await pool.query(
        `INSERT INTO app_counters (key, value) VALUES ($1, 1)
         ON CONFLICT (key) DO UPDATE SET value = app_counters.value + 1`,
        [key],
      );
      return;
    }
  } catch { /* counters are best effort */ }
  memoryCounters.set(key, (memoryCounters.get(key) || 0) + 1);
}

export async function getStats(): Promise<AdminStats> {
  if (await initDb() && pool) {
    const agg = await pool.query(`
      SELECT COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status='pending')::int AS pending,
        COUNT(*) FILTER (WHERE status='approved')::int AS approved,
        COUNT(*) FILTER (WHERE status='rejected')::int AS rejected,
        COALESCE(SUM(amount) FILTER (WHERE status='approved'),0)::int AS revenue
      FROM vip_requests`);
    const counters = await pool.query('SELECT key, value FROM app_counters');
    const cmap = new Map(counters.rows.map((r: any) => [r.key, Number(r.value)]));
    return {
      ...agg.rows[0],
      visits: cmap.get('visits') || 0,
      generations: cmap.get('generations') || 0,
      persistent: true,
      dbConfigured: true,
    };
  }
  const all = [...memoryRequests.values()];
  return {
    total: all.length,
    pending: all.filter((r) => r.status === 'pending').length,
    approved: all.filter((r) => r.status === 'approved').length,
    rejected: all.filter((r) => r.status === 'rejected').length,
    revenue: all.filter((r) => r.status === 'approved').reduce((s, r) => s + r.amount, 0),
    visits: memoryCounters.get('visits') || 0,
    generations: memoryCounters.get('generations') || 0,
    persistent: false,
    dbConfigured: !!process.env.DATABASE_URL,
  };
}
