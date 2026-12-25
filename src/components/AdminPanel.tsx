import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck, Lock, RefreshCw, LogOut, Clock, CheckCircle2, XCircle,
  Wallet, Users, Eye, X, Crown, BarChart3, Database, AlertTriangle,
} from 'lucide-react';

interface Stats {
  total: number; pending: number; approved: number; rejected: number;
  revenue: number; visits: number; generations: number; persistent: boolean; dbConfigured?: boolean;
}
interface VipRequest {
  id: string; method: string; senderName: string; senderPhone: string;
  transactionId: string; amount: number; status: string;
  createdAt: string; decidedAt: string | null; screenshot?: string | null;
}
interface VipUser {
  id: string; senderName: string; senderPhone: string; method: string;
  amount: number; approvedAt: string; expiresAt: string; active: boolean;
}

const METHOD_LABEL: Record<string, string> = { kbzpay: 'KBZPay', wavepay: 'WavePay', ayapay: 'AYA Pay' };

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Yangon', hour12: false });
}

export function AdminPanel() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [notConfigured, setNotConfigured] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [requests, setRequests] = useState<VipRequest[]>([]);
  const [vipUsers, setVipUsers] = useState<VipUser[]>([]);
  const [tab, setTab] = useState<'pending' | 'all' | 'vip'>('pending');
  const [loading, setLoading] = useState(false);
  const [shot, setShot] = useState<string | null>(null);
  const [busyId, setBusyId] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [s, r, v] = await Promise.all([
        fetch('/api/admin/stats', { credentials: 'include' }).then((x) => x.json()),
        fetch('/api/admin/requests', { credentials: 'include' }).then((x) => x.json()),
        fetch('/api/admin/vip-users', { credentials: 'include' }).then((x) => x.json()),
      ]);
      if (s.success) setStats(s.stats);
      if (r.success) setRequests(r.requests);
      if (v.success) setVipUsers(v.users);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch('/api/admin/me', { credentials: 'include' })
      .then(async (res) => {
        if (res.status === 503) { setNotConfigured(true); setAuthed(false); return; }
        const ok = res.ok;
        setAuthed(ok);
        if (ok) void loadAll();
      })
      .catch(() => setAuthed(false));
  }, [loadAll]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setPassword('');
        setAuthed(true);
        void loadAll();
      } else {
        if (res.status === 503) setNotConfigured(true);
        setLoginError(data.error || 'Login failed.');
      }
    } catch {
      setLoginError('Network error. ပြန်စမ်းပါ။');
    } finally {
      setLoggingIn(false);
    }
  }

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    setAuthed(false);
    setStats(null);
    setRequests([]);
    setVipUsers([]);
  }

  async function decide(id: string, action: 'approve' | 'reject') {
    const label = action === 'approve' ? 'Approve (VIP ဖွင့်မည်)' : 'Reject (ငြင်းမည်)';
    if (!window.confirm(`${id} ကို ${label} သေချာလား?`)) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/requests/${id}/${action}`, { method: 'POST', credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) window.alert(data.error || 'Failed.');
      await loadAll();
    } finally {
      setBusyId('');
    }
  }

  async function viewShot(id: string) {
    const res = await fetch(`/api/admin/requests/${id}`, { credentials: 'include' });
    const data = await res.json().catch(() => ({}));
    if (data.success && data.request.screenshot) setShot(data.request.screenshot);
    else window.alert('Screenshot မရှိပါ။ Telegram message မှာ ကြည့်ပါ။');
  }

  const shown = tab === 'pending' ? requests.filter((r) => r.status === 'pending') : requests;

  return (
    <div className="min-h-screen text-slate-100 font-sans" style={{ background: 'radial-gradient(1100px 600px at 15% -10%, rgba(124,58,237,.45), transparent 60%), radial-gradient(900px 500px at 95% 0%, rgba(14,165,233,.35), transparent 55%), radial-gradient(800px 600px at 50% 110%, rgba(245,158,11,.22), transparent 60%), #050816' }}>
      <div className="mx-auto max-w-3xl px-4 py-6 pb-16">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 shadow-lg shadow-fuchsia-500/30">
              <ShieldCheck className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold leading-tight">Admin Panel</h1>
              <p className="text-xs text-slate-400">StickerCraft & GIF Studio</p>
            </div>
          </div>
          {authed && (
            <div className="flex gap-2">
              <button onClick={() => void loadAll()} className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold hover:bg-white/10">
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </button>
              <button onClick={() => void logout()} className="flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20">
                <LogOut className="h-3.5 w-3.5" /> ထွက်မည်
              </button>
            </div>
          )}
        </header>

        {authed === null && <p className="mt-16 text-center text-sm text-slate-400">စစ်ဆေးနေပါသည်…</p>}

        {authed === false && (
          <form onSubmit={login} className="mx-auto mt-14 max-w-sm rounded-3xl border border-white/10 bg-white/[0.06] p-6 shadow-2xl backdrop-blur-xl">
            <div className="mb-1 flex items-center gap-2 text-lg font-bold"><Lock className="h-5 w-5 text-amber-300" /> Admin Login</div>
            <p className="mb-5 text-xs text-slate-400">Admin Password ထည့်ပြီး ဝင်ပါ။</p>
            {notConfigured && (
              <div className="mb-4 flex gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Admin Panel မပြင်ဆင်ရသေးပါ။ Vercel Environment Variables မှာ <b>ADMIN_PASSWORD</b> ထည့်ပြီးမှ Login ဝင်လို့ရပါမယ်။</span>
              </div>
            )}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin Password"
              autoComplete="current-password"
              className="w-full rounded-2xl border border-white/15 bg-slate-950/60 px-4 py-3 text-sm outline-none focus:border-fuchsia-400"
            />
            {loginError && <p className="mt-3 text-xs font-semibold text-rose-300">{loginError}</p>}
            <button disabled={loggingIn || !password} className="mt-4 w-full rounded-2xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-400 py-3 text-sm font-extrabold text-white shadow-lg shadow-fuchsia-500/25 disabled:opacity-50">
              {loggingIn ? 'ဝင်နေပါသည်…' : 'Login ဝင်မည်'}
            </button>
          </form>
        )}

        {authed && stats && (
          <>
            {!stats.persistent && (
              <div className="mt-5 flex gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
                <Database className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{stats.dbConfigured
                  ? 'Database ချိတ်ထားပေမယ့် အခု ဆက်သွယ်လို့ မရသေးပါ — server က အလိုအလျောက် ပြန်ချိတ်ဖို့ ကြိုးစားနေပါတယ်။ ခဏနေမှ Refresh လုပ်ကြည့်ပါ။'
                  : 'Database (DATABASE_URL) မချိတ်ရသေးလို့ data က server restart လုပ်ရင် ပျောက်ပါမယ်။ Neon free DB ချိတ်လိုက်ရင် အမြဲတမ်း သိမ်းပါမယ်။'}</span>
              </div>
            )}

            <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: Clock, label: 'စောင့်ဆိုင်းနေဆဲ', value: stats.pending, cls: 'text-amber-300' },
                { icon: CheckCircle2, label: 'Approve ပြီးသား', value: stats.approved, cls: 'text-emerald-300' },
                { icon: Wallet, label: 'ဝင်ငွေ (MMK)', value: stats.revenue.toLocaleString(), cls: 'text-sky-300' },
                { icon: BarChart3, label: 'Request စုစုပေါင်း', value: stats.total, cls: 'text-fuchsia-300' },
              ].map((c) => (
                <div key={c.label} className="rounded-3xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-xl">
                  <c.icon className={`h-5 w-5 ${c.cls}`} />
                  <div className="mt-2 font-display text-2xl font-bold">{c.value}</div>
                  <div className="text-[11px] font-semibold text-slate-400">{c.label}</div>
                </div>
              ))}
            </section>
            <p className="mt-3 text-center text-[11px] text-slate-500">
              Rejected: {stats.rejected} · Page visits: {stats.visits.toLocaleString()} · Generations: {stats.generations.toLocaleString()}
            </p>

            <nav className="mt-5 flex rounded-full border border-white/10 bg-white/[0.05] p-1 text-xs font-bold">
              {([
                ['pending', `⏳ Pending (${stats.pending})`],
                ['all', '🧾 Request အားလုံး'],
                ['vip', `👑 VIP Users (${vipUsers.filter((u) => u.active).length})`],
              ] as const).map(([key, label]) => (
                <button key={key} onClick={() => setTab(key)} className={`flex-1 rounded-full px-2 py-2.5 transition ${tab === key ? 'bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow' : 'text-slate-400 hover:text-white'}`}>
                  {label}
                </button>
              ))}
            </nav>

            {tab !== 'vip' && (
              <section className="mt-4 space-y-3">
                {shown.length === 0 && (
                  <div className="rounded-3xl border border-white/10 bg-white/[0.05] p-8 text-center text-sm text-slate-400">
                    {tab === 'pending' ? 'စောင့်ဆိုင်းနေတဲ့ payment request မရှိပါ 🎉' : 'Payment request မရှိသေးပါ။'}
                  </div>
                )}
                {shown.map((r) => (
                  <article key={r.id} className="rounded-3xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-xl">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-bold">{r.senderName} <span className="text-xs font-semibold text-slate-400">· {METHOD_LABEL[r.method] || r.method}</span></div>
                        <div className="mt-0.5 text-xs text-slate-400">{r.senderPhone} · Txn: <span className="font-mono text-slate-300">{r.transactionId}</span></div>
                        <div className="mt-0.5 text-[11px] text-slate-500">{r.id} · {fmtDate(r.createdAt)}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-display font-bold text-amber-300">{r.amount.toLocaleString()} MMK</div>
                        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold ${r.status === 'pending' ? 'bg-amber-500/15 text-amber-300' : r.status === 'approved' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
                          {r.status === 'pending' ? '⏳ PENDING' : r.status === 'approved' ? '✅ APPROVED' : '❌ REJECTED'}
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => void viewShot(r.id)} className="flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-300 hover:bg-sky-500/20">
                        <Eye className="h-3.5 w-3.5" /> Screenshot ကြည့်မည်
                      </button>
                      {r.status === 'pending' && (
                        <>
                          <button disabled={busyId === r.id} onClick={() => void decide(r.id, 'approve')} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 px-3 py-2 text-xs font-extrabold text-white disabled:opacity-50">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button disabled={busyId === r.id} onClick={() => void decide(r.id, 'reject')} className="flex items-center justify-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-extrabold text-rose-300 disabled:opacity-50">
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </section>
            )}

            {tab === 'vip' && (
              <section className="mt-4 space-y-3">
                {vipUsers.length === 0 && (
                  <div className="rounded-3xl border border-white/10 bg-white/[0.05] p-8 text-center text-sm text-slate-400">
                    <Users className="mx-auto mb-2 h-6 w-6 text-slate-500" /> VIP user မရှိသေးပါ။
                  </div>
                )}
                {vipUsers.map((u) => (
                  <article key={u.id} className="flex items-center justify-between gap-3 rounded-3xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-xl">
                    <div>
                      <div className="flex items-center gap-1.5 font-bold"><Crown className="h-4 w-4 text-amber-300" /> {u.senderName}</div>
                      <div className="mt-0.5 text-xs text-slate-400">{u.senderPhone} · {METHOD_LABEL[u.method] || u.method} · {u.amount.toLocaleString()} MMK</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">Approve: {fmtDate(u.approvedAt)} · ကုန်ဆုံးရက်: {fmtDate(u.expiresAt)}</div>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${u.active ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-500/20 text-slate-400'}`}>
                      {u.active ? 'ACTIVE' : 'EXPIRED'}
                    </span>
                  </article>
                ))}
              </section>
            )}
          </>
        )}

        <footer className="mt-10 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-bold text-amber-300">
            ✨ Creator by HTET MYET AUNG
          </span>
          <div className="mt-3"><a href="/" className="text-xs font-semibold text-slate-400 hover:text-white">← App သို့ ပြန်သွားမည်</a></div>
        </footer>
      </div>

      {shot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4" onClick={() => setShot(null)}>
          <button className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white" aria-label="Close"><X className="h-5 w-5" /></button>
          <img src={shot} alt="Payment screenshot" className="max-h-[88vh] max-w-full rounded-2xl shadow-2xl" />
        </div>
      )}
    </div>
  );
}
