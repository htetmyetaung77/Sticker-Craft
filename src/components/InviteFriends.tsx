import React, { useState } from 'react';
import { Share2, Copy, Check, Send, Sparkles } from 'lucide-react';
import { Language } from '../types';

interface InviteFriendsProps {
  lang: Language;
  freeTrialsRemaining?: number;
  onAddFreeTrial?: (count?: number) => void;
  onNavigateToStickers: () => void;
}

export const InviteFriends: React.FC<InviteFriendsProps> = ({ lang, onNavigateToStickers }) => {
  const [copied, setCopied] = useState(false);
  const appUrl = 'https://stickercraft-gif-studio.onrender.com';
  const botUrl = 'https://t.me/sticker_craftt_bot';
  const shareText = lang === 'my'
    ? 'StickerCraft မှာ AI Telegram Sticker နဲ့ GIF တွေ အခမဲ့ ထုတ်လို့ရတယ် 🎨'
    : 'Create AI Telegram stickers and GIFs with StickerCraft 🎨';

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable */ }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-violet-600/20 via-slate-900 to-amber-500/10 p-6 text-center shadow-2xl sm:p-8">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 shadow-lg shadow-fuchsia-500/30">
          <Share2 className="h-7 w-7 text-white" />
        </div>
        <h1 className="font-display text-2xl font-bold text-white">
          {lang === 'my' ? 'သူငယ်ချင်းတွေကို မျှဝေပါ' : 'Share with Friends'}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400">
          {lang === 'my'
            ? 'StickerCraft ကို ကြိုက်ရင် သူငယ်ချင်းတွေဆီ link မျှဝေပေးပါ။ AI Sticker နဲ့ GIF တွေ အတူတူ ထုတ်ကြရအောင်!'
            : 'Enjoying StickerCraft? Share the link so your friends can create AI stickers and GIFs too!'}
        </p>
        <div className="mx-auto mt-6 flex max-w-md items-center gap-2 rounded-2xl border border-slate-700 bg-slate-950/70 p-2 pl-4">
          <span className="flex-1 truncate text-left text-xs text-slate-300">{appUrl}</span>
          <button onClick={() => void copyLink()} className="flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-500">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? (lang === 'my' ? 'ကူးပြီးပြီ' : 'Copied') : (lang === 'my' ? 'ကူးမည်' : 'Copy')}
          </button>
        </div>
        <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
          <a href={`https://t.me/share/url?url=${encodeURIComponent(appUrl)}&text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-sky-600 px-5 py-3 text-sm font-bold text-white hover:bg-sky-500">
            <Send className="h-4 w-4" /> Telegram ဖြင့် မျှဝေမည်
          </a>
          <a href={botUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-bold text-slate-200 hover:border-sky-500">
            🤖 @sticker_craftt_bot
          </a>
        </div>
        <button onClick={onNavigateToStickers} className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-amber-300 hover:text-amber-200">
          <Sparkles className="h-4 w-4" /> {lang === 'my' ? 'Sticker ထုတ်ရန် သွားမည်' : 'Go create stickers'}
        </button>
      </div>
    </div>
  );
};
