import React, { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { StickerMaker } from './components/StickerMaker';
import { GifMaker } from './components/GifMaker';
import { TelegramBotChat } from './components/TelegramBotChat';
import { InviteFriends } from './components/InviteFriends';
import { AdminPanel } from './components/AdminPanel';
import { OurBots } from './components/OurBots';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { StickerItem, Language } from './types';
import { INITIAL_PRESETS } from './utils/stickerPresets';
import { translations } from './utils/translations';


export default function App() {
  const [lang, setLang] = useState<Language>('my'); // Default to Myanmar as requested
  const [activeTab, setActiveTab] = useState<'stickers' | 'gif' | 'bot-chat' | 'invite'>(() => {
    // Bot buttons deep-link with ?tab=sticker|gif|video|editor|gallery (or #tab).
    // Honor it on load so "Sticker ဖန်တီးရန်" never lands on the wrong tab.
    try {
      const q = new URLSearchParams(window.location.search);
      const raw = (q.get('tab') || window.location.hash.replace(/^#\/?/, '') || '').toLowerCase();
      if (['gif', 'video'].includes(raw)) return 'gif';
      if (['invite', 'gallery', 'share'].includes(raw)) return 'invite';
      if (['bot-chat', 'chat'].includes(raw)) return 'bot-chat';
      return 'stickers'; // sticker, stickers, editor, create, default
    } catch { return 'stickers'; }
  });
  const [freeTrialsRemaining, setFreeTrialsRemaining] = useState(1);
  const [maintenance, setMaintenance] = useState(false);

  // Whole-app maintenance notice (MAINTENANCE_MODE=on on the server).
  useEffect(() => {
    fetch('/api/config')
      .then((r) => r.json())
      .then((d) => setMaintenance(Boolean(d?.maintenance)))
      .catch(() => {});
  }, []);

  const t = translations[lang];

  useEffect(() => { window.scrollTo({ top: 0 }); }, [activeTab]);

  if (typeof window !== 'undefined' && window.location.pathname === '/admin') {
    return <AdminPanel />;
  }

  if (typeof window !== 'undefined' && window.location.pathname === '/privacy') {
    return <PrivacyPolicy />;
  }

  return (
    <div className="app-bg min-h-screen text-slate-100 flex flex-col font-sans selection:bg-fuchsia-500 selection:text-white">
      {/* Top Bar Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        lang={lang}
        setLang={setLang}
        freeTrialsLeft={freeTrialsRemaining}
      />

      {maintenance && (
        <div className="mx-auto w-full max-w-7xl px-4 pt-4">
          <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
            🛠 <b>Sticker Craft ကို ပြင်ဆင်နေပါသည် (Maintenance)</b>
            <br />
            ခဏစောင့်ပြီး ပြန်လာခဲ့ပါ။ ပြင်ဆင်နေစဉ်အတွင်း Sticker/GIF ထုတ်ခြင်းနှင့် VIP ဝယ်ယူခြင်း ခဏ ရပ်ထားပါသည်၊ ငွေဖြတ်ခြင်း မရှိပါ။
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 pb-24 md:pb-16">
        {activeTab === 'stickers' && (
          <StickerMaker
            lang={lang}
            onAddToPack={() => {}}
          />
        )}

        {activeTab === 'gif' && (
          <GifMaker lang={lang} />
        )}

        {activeTab === 'bot-chat' && (
          <TelegramBotChat
            lang={lang}
            onNavigateToSticker={() => setActiveTab('stickers')}
          />
        )}


        {activeTab === 'invite' && (
          <InviteFriends
            lang={lang}
            freeTrialsRemaining={freeTrialsRemaining}
            onAddFreeTrial={(count = 1) => setFreeTrialsRemaining((prev) => prev + count)}
            onNavigateToStickers={() => setActiveTab('stickers')}
          />
        )}
      </main>

      <OurBots lang={lang} />

      {/* Clean Footer */}
      <footer className="border-t border-white/[0.06] bg-black/20 py-8 px-4 pb-28 sm:px-6 md:pb-8 lg:px-8">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-slate-300">StickerCraft Studio</span>
            <span aria-hidden="true">·</span>
            <span>AI Sticker & GIF Engine</span>
            <span aria-hidden="true">·</span>
            <span>Telegram Sticker Bot</span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="/privacy"
              className="hover:text-indigo-400 transition-colors font-medium"
            >
              Privacy Policy
            </a>
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'my' : 'en')}
              className="hover:text-indigo-400 transition-colors font-medium font-myanmar"
            >
              {lang === 'en' ? 'မြန်မာဘာသာသို့ ပြောင်းရန်' : 'Switch to English'}
            </button>
          </div>
        </div>
        <div className="mx-auto mt-4 max-w-7xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-bold text-amber-300">
            ✨ Creator by HTET MYET AUNG
          </span>
        </div>
      </footer>
    </div>
  );
}
