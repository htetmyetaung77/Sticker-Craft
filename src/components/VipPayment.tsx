import React, { useState } from 'react';
import { Copy, Check, Send, Loader2, ShieldCheck, Camera } from 'lucide-react';
import { Language } from '../types';

export const KBZPAY_NAME = 'MG HTET MYET AUNG';
export const KBZPAY_NUMBER = '09420236393';
export const VIP_PRICE_MMK = 10000;

// Same payment accounts / style as MYANMAR AI HUB
export const PAYMENT_METHODS = [
  { id: 'kbzpay', name: 'KBZPay', phone: '09420236393', accountName: 'MG Htet MYET Aung', letter: 'K', gradient: 'linear-gradient(135deg,#2563eb,#1e40af)' },
  { id: 'wavepay', name: 'WavePay', phone: '09779944100', accountName: 'Htet Myat Aung', letter: 'W', gradient: 'linear-gradient(135deg,#facc15,#f97316)' },
  { id: 'ayapay', name: 'AYA Pay', phone: '09779944100', accountName: 'Htet MYET Aung', letter: 'A', gradient: 'linear-gradient(135deg,#dc2626,#991b1b)' },
] as const;

type MethodId = (typeof PAYMENT_METHODS)[number]['id'];
type SubmitState = 'idle' | 'sending' | 'success' | 'error';

export const VipPayment: React.FC<{ lang: Language }> = ({ lang }) => {
  const my = lang === 'my';
  const [methodId, setMethodId] = useState<MethodId>('kbzpay');
  const method = PAYMENT_METHODS.find((m) => m.id === methodId) || PAYMENT_METHODS[0];
  const [copied, setCopied] = useState('');
  const [senderName, setSenderName] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [screenshot, setScreenshot] = useState('');
  const [screenshotName, setScreenshotName] = useState('');
  const [state, setState] = useState<SubmitState>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [requestId, setRequestId] = useState('');

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 2000);
    } catch { /* clipboard unavailable */ }
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMsg(my ? 'Screenshot က PNG / JPG / WebP ပဲ ရပါတယ်' : 'Screenshot must be PNG, JPG or WebP');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg(my ? 'Screenshot က 5MB ထက် မကြီးရပါ' : 'Screenshot must be under 5MB');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => { setScreenshot(String(reader.result || '')); setScreenshotName(file.name); setErrorMsg(''); };
    reader.onerror = () => setErrorMsg(my ? 'Screenshot ဖတ်လို့ မရပါ။ ထပ်ရွေးပါ။' : 'Could not read screenshot. Choose again.');
    reader.readAsDataURL(file);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === 'sending') return;
    if (!screenshot) {
      setState('error');
      setErrorMsg(my ? 'Payment Screenshot တင်ပေးပါ' : 'Please attach your payment screenshot');
      return;
    }
    setState('sending');
    setErrorMsg('');
    try {
      const res = await fetch('/api/vip-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: methodId,
          senderName: senderName.trim(),
          senderPhone: senderPhone.trim(),
          transactionId: transactionId.trim(),
          amountMmk: VIP_PRICE_MMK,
          screenshot,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || (my ? 'ပို့လို့ မရပါ။ ခဏနေမှ ပြန်စမ်းပါ။' : 'Could not submit. Please try again later.'));
      }
      setRequestId(data.requestId || '');
      setState('success');
    } catch (err: any) {
      setState('error');
      setErrorMsg(err?.message || (my ? 'ပို့လို့ မရပါ။' : 'Could not submit.'));
    }
  };

  const inputCls =
    'w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none';
  const labelCls = 'block text-[11px] font-bold uppercase tracking-wide text-slate-400 font-myanmar';

  if (state === 'success') {
    return (
      <div className="rounded-2xl border border-amber-500/40 bg-amber-950/30 p-4 text-center space-y-2">
        <ShieldCheck className="h-8 w-8 text-amber-400 mx-auto" />
        <p className="text-sm font-bold text-white font-myanmar">
          {my ? '⏳ Admin စစ်ဆေးနေပါသည်' : '⏳ Admin is verifying your payment'}
        </p>
        <p className="text-xs text-slate-300 font-myanmar">
          {my
            ? 'Payment တင်သွင်းပြီးပါပြီ။ Admin က စစ်ဆေးအတည်ပြုပြီးမှ VIP ကို ဖွင့်ပေးပါမည် — အလိုအလျောက် မပွင့်ပါ၊ ခဏစောင့်ပေးပါ။'
            : 'Payment submitted. VIP is activated only after admin verification — it does not unlock automatically, please allow a little time.'}
        </p>
        {requestId && <p className="text-[11px] text-slate-400 font-mono-code">Request ID: {requestId}</p>}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-white font-myanmar">{my ? 'ငွေပေးချေရန်' : 'Make Payment'}</span>
        <span className="text-sm font-bold text-amber-400 font-mono-code">
          VIP · {VIP_PRICE_MMK.toLocaleString()} MMK
        </span>
      </div>

      {/* Payment method tiles (AI Hub style) */}
      <div>
        <label className={labelCls}>{my ? 'Payment Method ရွေးပါ' : 'Choose payment method'}</label>
        <div className="mt-1.5 grid grid-cols-3 gap-2">
          {PAYMENT_METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={methodId === m.id}
              onClick={() => setMethodId(m.id)}
              className={`relative flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-xs font-bold transition-all active:scale-95 ${
                methodId === m.id
                  ? 'border-amber-500 bg-amber-500/10 text-white'
                  : 'border-slate-800 bg-slate-950 text-slate-300'
              }`}
            >
              {methodId === m.id && (
                <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-extrabold text-slate-950">✓</span>
              )}
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full text-base font-extrabold text-white"
                style={{ background: m.gradient }}
              >
                {m.letter}
              </span>
              {m.name}
            </button>
          ))}
        </div>
      </div>

      {/* Selected method detail */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3.5 space-y-3">
        <div>
          <span className={labelCls}>{method.name} · {my ? 'ဖုန်းနံပါတ်' : 'Phone number'}</span>
          <div className="mt-1 flex items-center gap-2">
            <span className="flex-1 font-mono-code text-base font-bold tracking-wide text-white">{method.phone}</span>
            <button type="button" onClick={() => copy(method.phone, 'phone')}
              className="flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700">
              {copied === 'phone' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {my ? 'ကူးရန်' : 'Copy'}
            </button>
          </div>
        </div>
        <div>
          <span className={labelCls}>Account Name</span>
          <div className="mt-1 flex items-center gap-2">
            <span className="flex-1 text-sm font-semibold text-white">{method.accountName}</span>
            <button type="button" onClick={() => copy(method.accountName, 'name')}
              className="flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700">
              {copied === 'name' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {my ? 'ကူးရန်' : 'Copy'}
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        <div>
          <label className={labelCls}>{my ? 'ငွေလွှဲသူ နာမည် *' : 'Sender name *'}</label>
          <input className={`${inputCls} mt-1`} value={senderName} onChange={(e) => setSenderName(e.target.value)}
            placeholder={my ? 'ငွေလွှဲသူ နာမည်' : 'Sender name'} required maxLength={80} />
        </div>
        <div>
          <label className={labelCls}>{my ? 'ငွေလွှဲသူ ဖုန်းနံပါတ် *' : 'Sender phone *'}</label>
          <input className={`${inputCls} mt-1`} value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)}
            placeholder="09xxxxxxxxx" required inputMode="tel" maxLength={20} />
        </div>
        <div>
          <label className={labelCls}>Transaction ID *</label>
          <input className={`${inputCls} mt-1`} value={transactionId} onChange={(e) => setTransactionId(e.target.value)}
            placeholder={my ? 'Payment app ထဲက Transaction ID ရိုက်ထည့်ပါ' : 'Enter the Transaction ID from your payment app'}
            required maxLength={64} />
        </div>
        <div>
          <label className={labelCls}>{my ? 'လွှဲလိုက်တဲ့ ပမာဏ (MMK)' : 'Amount transferred (MMK)'}</label>
          <input className={`${inputCls} mt-1`} type="number" value={VIP_PRICE_MMK} readOnly inputMode="numeric" />
        </div>
        <div>
          <label className={labelCls}>{my ? 'Payment Screenshot *' : 'Payment screenshot *'}</label>
          <label className="mt-1 flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-dashed border-slate-700 bg-slate-950 px-3 py-3.5 text-xs font-semibold text-slate-300 hover:border-amber-500 font-myanmar">
            <Camera className="h-5 w-5 text-amber-400" />
            <span>{screenshotName ? `✅ ${screenshotName}` : my ? '📸 Screenshot ရွေးရန်' : '📸 Choose screenshot'}</span>
            {screenshot && <img src={screenshot} alt="Payment screenshot" className="max-h-36 rounded-lg object-contain" />}
            <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={onFile} />
          </label>
        </div>
      </div>

      <p className="rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2.5 text-xs text-slate-300 font-myanmar">
        ℹ️ {my
          ? 'ငွေလွှဲပြီးမှ တင်သွင်းပါ။ Admin က စစ်ဆေးအတည်ပြုပြီးမှ VIP ကို ထည့်ပေးပါမယ် — အလိုအလျောက် မဝင်ပါ။'
          : 'Transfer first, then submit. An admin verifies manually before VIP is added — it is not automatic.'}
      </p>

      {state === 'error' && errorMsg && (
        <p className="rounded-xl border border-red-500/40 bg-red-950/30 px-3 py-2 text-xs text-red-300 font-myanmar">{errorMsg}</p>
      )}

      <button
        type="submit"
        disabled={state === 'sending'}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition-all hover:from-amber-400 hover:to-orange-400 active:scale-95 disabled:opacity-60 font-myanmar"
      >
        {state === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        <span>{my ? '✅ Payment တင်သွင်းမယ်' : '✅ Submit Payment'}</span>
      </button>
    </form>
  );
};
