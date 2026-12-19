import React from 'react';
import { Sparkles, Image as ImageIcon, Film, Languages, Send, Gift } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../utils/translations';

type Tab = 'stickers' | 'gif' | 'bot-chat' | 'invite';

interface NavbarProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  lang: Language;
  setLang: (lang: Language) => void;
  freeTrialsLeft: number;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, lang, setLang }) => {
  const t = translations[lang];
  const my = lang === 'my';

  const tabs: { id: Tab; icon: React.ReactNode; label: string; short: string }[] = [
    { id: 'stickers', icon: <ImageIcon className="h-5 w-5" />, label: t.navSticker, short: my ? 'စတစ်ကာ' : 'Sticker' },
    { id: 'gif', icon: <Film className="h-5 w-5" />, label: t.navGif, short: 'GIF' },
    { id: 'bot-chat', icon: <Send className="h-5 w-5" />, label: my ? 'Telegram Bot စမ်းသပ်ခန်း' : 'Live Bot Chat', short: 'Bot' },
    { id: 'invite', icon: <Gift className="h-5 w-5" />, label: my ? 'သူငယ်ချင်း ဖိတ်ခေါ်မည်' : 'Invite Friends', short: my ? 'ဖိတ်ခေါ်' : 'Invite' },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-white/[0.06] bg-[#070812]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <button type="button" className="flex min-w-0 items-center gap-2.5 text-left" onClick={() => setActiveTab('stickers')}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 via-fuchsia-500 to-amber-400 shadow-lg shadow-fuchsia-500/25">
              <Sparkles className="h-5 w-5 text-white" />
            </span>
            <span className="min-w-0 leading-none">
              <span className="font-display block truncate text-[17px] font-bold tracking-tight text-white">StickerCraft</span>
              <span className="mt-0.5 block text-[10px] font-medium tracking-wide text-slate-400">&amp; GIF Studio</span>
            </span>
          </button>

          <nav className="hidden items-center gap-1 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-1 md:flex">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-fuchsia-600/25'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                {tab.icon}
                <span className="font-myanmar">{tab.label}</span>
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'my' : 'en')}
            title="Switch Language / ဘာသာစကားပြောင်းရန်"
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-violet-400/50 hover:text-white"
          >
            <Languages className="h-3.5 w-3.5 text-fuchsia-400" />
            <span>{lang === 'en' ? 'မြန်မာ' : 'EN'}</span>
          </button>
        </div>
      </header>

      {/* Mobile bottom navigation — all 4 tabs always visible, no sideways scroll */}
      <nav
        className="fixed inset-x-0 bottom-0 z-50 border-t border-white/[0.08] bg-[#0a0a18]/95 backdrop-blur-xl md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-label="Main"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold leading-tight transition-colors ${
                  active ? 'text-white' : 'text-slate-500 active:text-slate-300'
                }`}
              >
                {active && (
                  <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-400" />
                )}
                <span className={active ? 'text-fuchsia-400' : ''}>{tab.icon}</span>
                <span className="font-myanmar max-w-full truncate">{tab.short}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
