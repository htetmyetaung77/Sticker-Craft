import React from 'react';
import { Bot, ExternalLink } from 'lucide-react';
import { Language } from '../types';

const BOTS = [
  {
    username: 'MMChannelHubBot',
    name: 'MM Channel Hub',
    descMy: 'Myanmar Telegram Channel / Group / Bot ရှာဖွေရန် Directory',
    descEn: 'Myanmar Telegram channel, group & bot directory',
    emoji: '📡',
    gradient: 'from-sky-500 to-indigo-600',
  },
  {
    username: 'myanmar_ai_hub_bot',
    name: 'MYANMAR AI HUB',
    descMy: 'AI Tools မျိုးစုံ တစ်နေရာတည်းမှာ သုံးနိုင်သည်',
    descEn: 'AI tools hub — many AI tools in one place',
    emoji: '🤖',
    gradient: 'from-violet-500 to-fuchsia-600',
  },
  {
    username: 'h_premiumstorebot',
    name: 'H-Premium Store',
    descMy: 'Telegram Premium နှင့် Digital ဝန်ဆောင်မှုများ ဝယ်ယူရန်',
    descEn: 'Telegram Premium & digital services store',
    emoji: '🛍️',
    gradient: 'from-amber-500 to-orange-600',
  },
  {
    username: 'sticker_craftt_bot',
    name: 'Sticker Craft Bot',
    descMy: 'AI Sticker နှင့် GIF များ Telegram ထဲမှာ ထုတ်ရန်',
    descEn: 'Create AI stickers & GIFs inside Telegram',
    emoji: '🎨',
    gradient: 'from-pink-500 to-rose-600',
  },
];

export const OurBots: React.FC<{ lang: Language }> = ({ lang }) => (
  <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
    <div className="mb-4 flex items-center gap-2">
      <Bot className="h-5 w-5 text-sky-400" />
      <h2 className="font-display text-lg font-bold text-white">
        {lang === 'my' ? 'ကျွန်ုပ်တို့၏ Bot များ' : 'Our Bots'}
      </h2>
      <span className="text-xs text-slate-500">{lang === 'my' ? 'နှိပ်ပြီး Telegram မှာ ဖွင့်ပါ' : 'Tap to open in Telegram'}</span>
    </div>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {BOTS.map((b) => (
        <a
          key={b.username}
          href={`https://t.me/${b.username}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group rounded-3xl border border-white/10 bg-white/[0.04] p-4 transition hover:border-sky-400/40 hover:bg-white/[0.07]"
        >
          <div className={`mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${b.gradient} text-xl shadow-lg`}>
            {b.emoji}
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-white">{b.name}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-sky-300" />
          </div>
          <div className="mt-0.5 text-xs font-semibold text-sky-300">@{b.username}</div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{lang === 'my' ? b.descMy : b.descEn}</p>
        </a>
      ))}
    </div>
  </section>
);
