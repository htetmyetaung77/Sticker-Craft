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
  const [activeTab, setActiveTab] = useState<'stickers' | 'gif' | 'bot-chat' | 'invite'>('stickers');
  const [freeTrialsRemaining, setFreeTrialsRemaining] = useState(1);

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
          <div className="mt-2">
            <a href="/admin" className="text-[11px] font-semibold text-slate-500 hover:text-amber-300">🛠️ Admin Panel</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
