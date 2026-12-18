import React, { useState } from 'react';
import { Copy, Check, Send, Loader2, ShieldCheck } from 'lucide-react';
import { Language } from '../types';

export const KBZPAY_NAME = 'MG HTET MYET AUNG';
export const KBZPAY_NUMBER = '09420236393';
export const VIP_PRICE_MMK = 10000;

interface VipPaymentProps {
  lang: Language;
}

type SubmitState = 'idle' | 'sending' | 'success' | 'error';

export const VipPayment: React.FC<VipPaymentProps> = ({ lang }) => {
  const my = lang === 'my';
  const [copied, setCopied] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [note, setNote] = useState('');
  const [state, setState] = useState<SubmitState>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(KBZPAY_NUMBER);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === 'sending') return;
    setState('sending');
    setErrorMsg('');
    try {
      const res = await fetch('/api/vip-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: senderName.trim(),
          senderPhone: senderPhone.trim(),
          transactionId: transactionId.trim(),
          note: note.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || (my ? 'ပို့လို့ မရပါ။ ခဏနေမှ ပြန်စမ်းပါ။' : 'Could not submit. Please try again later.'));
      }
      setState('success');
    } catch (err: any) {
      setState('error');
      setErrorMsg(err?.message || (my ? 'ပို့လို့ မရပါ။' : 'Could not submit.'));
    }
  };

  const inputCls =
    'w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none';

  if (state === 'success') {
    return (
      <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-4 text-center space-y-2">
        <ShieldCheck className="h-8 w-8 text-emerald-400 mx-auto" />
        <p className="text-sm font-bold text-white font-myanmar">
          {my ? 'VIP တောင်းဆိုမှု ပို့ပြီးပါပြီ ✅' : 'VIP request submitted ✅'}
        </p>
        <p className="text-xs text-slate-300 font-myanmar">
          {my
            ? 'Admin က KBZPay ငွေလွှဲကို စစ်ဆေးအတည်ပြုပြီးမှ VIP ကို ဖွင့်ပေးပါမည်။ ချက်ချင်း အလိုအလျောက် မပွင့်ပါ။'
            : 'VIP will be activated only after the admin verifies your KBZPay transfer. It does not unlock automatically.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* KBZPay account box */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0054A6] text-[11px] font-extrabold text-white">
              KBZ
            </span>
            <div>
              <span className="block text-sm font-bold text-white">KBZPay</span>
              <span className="block text-[11px] text-slate-400">{KBZPAY_NAME}</span>
            </div>
          </div>
          <div className="text-right">
            <span className="block font-mono-code text-base font-bold text-amber-400">10,000 MMK</span>
            <span className="block text-[11px] text-slate-400 font-myanmar">
              {my ? 'VIP ၁ လ' : 'VIP / 1 month'}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-900 px-3 py-2.5">
          <span className="font-mono-code text-base font-bold tracking-wide text-white">{KBZPAY_NUMBER}</span>
          <button
            type="button"
            onClick={copyNumber}
            className="flex items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span className="font-myanmar">{copied ? (my ? 'ကူးပြီး' : 'Copied') : my ? 'နံပါတ်ကူးရန်' : 'Copy number'}</span>
          </button>
        </div>

        <ol className="list-decimal space-y-1 pl-5 text-xs text-slate-300 font-myanmar">
          <li>
            {my
              ? `KBZPay ဖြင့် ${KBZPAY_NUMBER} (${KBZPAY_NAME}) သို့ 10,000 MMK အရင် လွှဲပါ။`
              : `First transfer 10,000 MMK via KBZPay to ${KBZPAY_NUMBER} (${KBZPAY_NAME}).`}
          </li>
          <li>
            {my
              ? 'ပြီးရင် အောက်က form မှာ လွှဲသူနာမည်၊ ဖုန်းနံပါတ်နဲ့ Transaction ID ဖြည့်ပြီး ပို့ပါ။'
              : 'Then fill in the form below with your name, phone and transaction ID.'}
          </li>
          <li>
            {my
              ? 'Admin က ငွေလွှဲကို စစ်ဆေးအတည်ပြုပြီးမှ VIP ဖွင့်ပေးပါမည်။ အလိုအလျောက် ချက်ချင်း မပွင့်ပါ။'
              : 'VIP is activated only after admin verification — no automatic unlock.'}
          </li>
        </ol>
      </div>

      {/* Request form */}
      <form onSubmit={submit} className="space-y-2.5">
        <input
          className={inputCls}
          value={senderName}
          onChange={(e) => setSenderName(e.target.value)}
          placeholder={my ? 'ငွေလွှဲသူ နာမည် *' : 'Sender name *'}
          required
          maxLength={80}
        />
        <input
          className={inputCls}
          value={senderPhone}
          onChange={(e) => setSenderPhone(e.target.value)}
          placeholder={my ? 'ငွေလွှဲသူ ဖုန်းနံပါတ် *' : 'Sender phone number *'}
          required
          inputMode="tel"
          maxLength={20}
        />
        <input
          className={inputCls}
          value={transactionId}
          onChange={(e) => setTransactionId(e.target.value)}
          placeholder={my ? 'Transaction ID / နောက်ဆုံးဂဏန်းများ *' : 'Transaction ID / last digits *'}
          required
          maxLength={64}
        />
        <input
          className={inputCls}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={my ? 'မှတ်ချက် (မထည့်လည်း ရသည်)' : 'Note (optional)'}
          maxLength={200}
        />

        {state === 'error' && (
          <p className="rounded-xl border border-red-500/40 bg-red-950/30 px-3 py-2 text-xs text-red-300 font-myanmar">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={state === 'sending'}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition-all hover:from-amber-400 hover:to-orange-400 active:scale-95 disabled:opacity-60 font-myanmar"
        >
          {state === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          <span>{my ? 'VIP တောင်းဆိုမှု ပို့မည်' : 'Submit VIP request'}</span>
        </button>
      </form>
    </div>
  );
};
