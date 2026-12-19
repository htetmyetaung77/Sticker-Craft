import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

interface Section {
  title: string;
  body: React.ReactNode;
}

const englishSections: Section[] = [
  {
    title: 'Information we use',
    body: (
      <>
        <p>
          When you use the Sticker Craft bot or Telegram Mini App, Telegram provides basic
          account information such as your Telegram user ID, name or username, and chat ID.
          We use it to reply to you, deliver stickers, and operate bot and VIP features.
        </p>
        <p>
          When you generate a sticker or GIF, your text prompt and choices such as style,
          emotion, and caption are sent to our server and to AI providers to create the
          result. A custom photo you add in the web sticker maker is processed in your
          browser to build the sticker.
        </p>
        <p>
          If you submit a manual VIP payment, we collect the payment method, sender name,
          sender phone number, transaction ID, amount, and payment screenshot you provide.
          Your IP address may also be used for security and rate limiting, and we keep
          aggregate visit and generation counters. An admin session cookie is used only for
          the Admin Panel sign-in.
        </p>
      </>
    ),
  },
  {
    title: 'AI and other service providers',
    body: (
      <p>
        Sticker generation is processed by Google Gemini, with Pollinations used as a
        fallback when Gemini is unavailable. GIF action prompts may also be processed by
        Gemini. Telegram, our hosting provider, and our database provider (Neon Postgres)
        process data as needed to run the service. Their own privacy policies also apply
        to their processing.
      </p>
    ),
  },
  {
    title: 'VIP payments',
    body: (
      <p>
        VIP is activated only after manual admin verification. Your VIP payment request,
        including the screenshot, is stored in our database, and the screenshot is forwarded
        to the admin through Telegram so the transfer can be checked. Payment account
        details are shown only inside the payment panel and the bot VIP message — they are
        not listed in this policy.
      </p>
    ),
  },
  {
    title: 'Third-party advertising (Adexium)',
    body: (
      <p>
        Inside the Telegram Mini App only, third-party ads are served by Adexium. To serve
        and measure those ads, Adexium may process technical identifiers such as your
        Telegram user ID, IP address, and device/platform data. Ads are not loaded for
        plain web visitors or on the Admin Panel and this privacy page. Gambling and adult
        ad categories are set to be blocked for this app.
      </p>
    ),
  },
  {
    title: 'How we use and keep data',
    body: (
      <>
        <p>
          We use data only to operate Sticker Craft: generating and delivering stickers and
          GIFs, verifying VIP payments, preventing abuse, and keeping the service working.
          We do not sell your personal data.
        </p>
        <p>
          Prompts and generated images are processed to return your result and are not saved
          to our app database. VIP payment records and screenshots are kept only as long as
          needed to operate the service, verify payments, and handle support. You can ask us
          to delete your VIP payment record through the contact below.
        </p>
      </>
    ),
  },
  {
    title: 'Contact',
    body: (
      <p>
        Questions about this policy: message the bot{' '}
        <a className="font-semibold text-sky-300 hover:text-sky-200" href="https://t.me/sticker_craftt_bot">
          @sticker_craftt_bot
        </a>{' '}
        or the owner{' '}
        <a className="font-semibold text-sky-300 hover:text-sky-200" href="https://t.me/player00h">
          @player00h
        </a>{' '}
        on Telegram. This policy may be updated when the service changes; the latest version
        will always be on this page.
      </p>
    ),
  },
];

const myanmarSections: Section[] = [
  {
    title: 'ကျွန်ုပ်တို့ အသုံးပြုသော အချက်အလက်များ',
    body: (
      <>
        <p>
          Sticker Craft bot သို့မဟုတ် Telegram Mini App ကို သုံးတဲ့အခါ Telegram က သင့်ရဲ့
          Telegram user ID၊ နာမည် သို့မဟုတ် username နဲ့ chat ID စတဲ့ အခြေခံ account
          အချက်အလက်တွေကို ပေးပါတယ်။ အဲဒါတွေကို သင့်ဆီ ပြန်ဖြေဖို့၊ sticker ပို့ပေးဖို့နဲ့
          bot နဲ့ VIP လုပ်ဆောင်ချက်တွေ လည်ပတ်ဖို့ပဲ သုံးပါတယ်။
        </p>
        <p>
          Sticker သို့မဟုတ် GIF ထုတ်တဲ့အခါ သင်ရေးတဲ့ prompt နဲ့ style၊ emotion၊ caption
          စတဲ့ ရွေးချယ်မှုတွေကို ရလဒ်ထုတ်ပေးဖို့ ကျွန်ုပ်တို့ရဲ့ server နဲ့ AI provider
          တွေဆီ ပို့ပါတယ်။ Web sticker maker မှာ သင်ထည့်တဲ့ ကိုယ်ပိုင်ဓာတ်ပုံကိုတော့
          sticker လုပ်ဖို့ သင့်ရဲ့ browser ထဲမှာပဲ လုပ်ဆောင်ပါတယ်။
        </p>
        <p>
          Manual VIP payment တင်တဲ့အခါ payment method၊ ငွေလွှဲသူနာမည်၊ ငွေလွှဲသူဖုန်းနံပါတ်၊
          transaction ID၊ ပမာဏနဲ့ သင်တင်ပေးတဲ့ payment screenshot ကို လက်ခံပါတယ်။
          လုံခြုံရေးနဲ့ rate limiting အတွက် သင့်ရဲ့ IP address ကိုလည်း သုံးနိုင်ပြီး
          စုစုပေါင်း visit နဲ့ generation အရေအတွက်ကိုပဲ မှတ်ထားပါတယ်။ Admin session
          cookie ကိုတော့ Admin Panel ဝင်ဖို့အတွက်ပဲ သုံးပါတယ်။
        </p>
      </>
    ),
  },
  {
    title: 'AI နှင့် အခြား service provider များ',
    body: (
      <p>
        Sticker ထုတ်လုပ်မှုကို Google Gemini က လုပ်ဆောင်ပြီး Gemini သုံးမရတဲ့အခါ
        Pollinations ကို အစားထိုး သုံးပါတယ်။ GIF action prompt တွေကိုလည်း Gemini က
        လုပ်ဆောင်နိုင်ပါတယ်။ Telegram၊ hosting provider နဲ့ database provider
        (Neon Postgres) တို့ကလည်း service လည်ပတ်ဖို့ လိုအပ်သလောက် အချက်အလက်တွေကို
        လုပ်ဆောင်ပါတယ်။ သူတို့ရဲ့ ကိုယ်ပိုင် privacy policy တွေလည်း သက်ဆိုင်ပါတယ်။
      </p>
    ),
  },
  {
    title: 'VIP payment များ',
    body: (
      <p>
        VIP ကို admin က ကိုယ်တိုင် စစ်ဆေးပြီးမှပဲ ဖွင့်ပေးပါတယ်။ Screenshot အပါအဝင်
        သင့်ရဲ့ VIP payment request ကို ကျွန်ုပ်တို့ရဲ့ database ထဲမှာ သိမ်းထားပြီး
        ငွေလွှဲမှု မှန်မမှန် စစ်နိုင်ဖို့ screenshot ကို Telegram ကနေတစ်ဆင့် admin ဆီ
        ပို့ပါတယ်။ Payment account အသေးစိတ်ကိုတော့ payment panel နဲ့ bot ရဲ့ VIP
        message ထဲမှာပဲ ပြထားပြီး ဒီ policy ထဲမှာ မဖော်ပြထားပါဘူး။
      </p>
    ),
  },
  {
    title: 'တတိယအဖွဲ့အစည်း ကြော်ငြာများ (Adexium)',
    body: (
      <p>
        Telegram Mini App ထဲမှာပဲ Adexium က တတိယအဖွဲ့အစည်း ကြော်ငြာတွေကို ပြပေးပါတယ်။
        အဲဒီကြော်ငြာတွေ ပြဖို့နဲ့ တိုင်းတာဖို့အတွက် Adexium က သင့်ရဲ့ Telegram user ID၊
        IP address နဲ့ device/platform အချက်အလက်တွေကို လုပ်ဆောင်နိုင်ပါတယ်။ သာမန်
        web ကနေ ဝင်ကြည့်သူတွေနဲ့ Admin Panel၊ ဒီ privacy page မှာတော့ ကြော်ငြာ
        မတင်ပါဘူး။ ဒီ app အတွက် gambling နဲ့ adult ကြော်ငြာ အမျိုးအစားတွေကို
        ပိတ်ထားပါတယ်။
      </p>
    ),
  },
  {
    title: 'အချက်အလက် အသုံးပြုမှုနှင့် သိမ်းဆည်းမှု',
    body: (
      <>
        <p>
          အချက်အလက်တွေကို Sticker Craft လည်ပတ်ဖို့အတွက်ပဲ သုံးပါတယ် — sticker နဲ့
          GIF ထုတ်ပြီး ပို့ပေးဖို့၊ VIP payment စစ်ဆေးဖို့၊ အလွဲသုံးမှု ကာကွယ်ဖို့နဲ့
          service အလုပ်လုပ်နေစေဖို့ ဖြစ်ပါတယ်။ သင့်ရဲ့ ကိုယ်ရေးအချက်အလက်တွေကို
          ကျွန်ုပ်တို့ မရောင်းပါဘူး။
        </p>
        <p>
          Prompt တွေနဲ့ ထုတ်ပြီးသား ပုံတွေကို ရလဒ်ပြန်ပေးဖို့ပဲ လုပ်ဆောင်ပြီး
          ကျွန်ုပ်တို့ရဲ့ app database ထဲမှာ မသိမ်းပါဘူး။ VIP payment မှတ်တမ်းတွေနဲ့
          screenshot တွေကိုတော့ service လည်ပတ်ဖို့၊ payment စစ်ဆေးဖို့နဲ့ support
          လုပ်ဖို့ လိုအပ်သလောက်ပဲ သိမ်းထားပါတယ်။ အောက်ပါ ဆက်သွယ်ရန်ကနေတစ်ဆင့်
          သင့်ရဲ့ VIP payment မှတ်တမ်းကို ဖျက်ပေးဖို့ တောင်းဆိုနိုင်ပါတယ်။
        </p>
      </>
    ),
  },
  {
    title: 'ဆက်သွယ်ရန်',
    body: (
      <p>
        ဒီ policy အကြောင်း မေးချင်ရင် Telegram မှာ bot{' '}
        <a className="font-semibold text-sky-300 hover:text-sky-200" href="https://t.me/sticker_craftt_bot">
          @sticker_craftt_bot
        </a>{' '}
        သို့မဟုတ် owner{' '}
        <a className="font-semibold text-sky-300 hover:text-sky-200" href="https://t.me/player00h">
          @player00h
        </a>{' '}
        ကို ဆက်သွယ်ပါ။ Service ပြောင်းလဲတဲ့အခါ ဒီ policy ကို ပြင်ဆင်နိုင်ပြီး
        နောက်ဆုံးဗားရှင်းကို ဒီစာမျက်နှာမှာပဲ အမြဲတွေ့နိုင်ပါတယ်။
      </p>
    ),
  },
];

function PolicyBlock({
  heading,
  updated,
  sections,
  myanmar = false,
}: {
  heading: string;
  updated: string;
  sections: Section[];
  myanmar?: boolean;
}) {
  return (
    <section className={myanmar ? 'font-myanmar' : undefined}>
      <h2 className="font-display text-2xl font-bold text-white">{heading}</h2>
      <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{updated}</p>
      <div className="mt-5 space-y-4">
        {sections.map((section) => (
          <article
            key={section.title}
            className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-lg"
          >
            <h3 className="text-base font-bold text-white">{section.title}</h3>
            <div className="mt-2 space-y-3 text-sm leading-relaxed text-slate-300">{section.body}</div>
          </article>
        ))}
      </div>
    </section>
  );
}

export const PrivacyPolicy: React.FC = () => (
  <div className="min-h-screen bg-slate-950 font-sans text-slate-100 selection:bg-indigo-500 selection:text-white">
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <a
        href="/"
        className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-sky-400/40 hover:text-sky-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Sticker Craft
      </a>

      <header className="mt-8 flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 shadow-lg">
          <ShieldCheck className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-bold leading-tight text-white">
            Privacy Policy
          </h1>
          <p className="font-myanmar mt-1 text-sm text-slate-400">
            Sticker Craft — ကိုယ်ရေးအချက်အလက် မူဝါဒ
          </p>
        </div>
      </header>

      <div className="mt-10 space-y-14">
        <PolicyBlock
          heading="Privacy Policy (English)"
          updated="Last updated: December 19, 2026"
          sections={englishSections}
        />
        <PolicyBlock
          heading="ကိုယ်ရေးအချက်အလက် မူဝါဒ (မြန်မာ)"
          updated="နောက်ဆုံး ပြင်ဆင်သည့်ရက် — ၂၀၂၆ ဒီဇင်ဘာ ၁၉"
          sections={myanmarSections}
          myanmar
        />
      </div>

      <footer className="mt-14 border-t border-slate-900 pt-8 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-bold text-amber-300">
          ✨ Creator by HTET MYET AUNG
        </span>
        <div className="mt-4">
          <a href="/" className="text-sm font-semibold text-sky-300 hover:text-sky-200">
            Sticker Craft
          </a>
        </div>
      </footer>
    </main>
  </div>
);
