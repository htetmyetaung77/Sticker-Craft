# 🚀 Deployment Guide / အက်ပ်ကို အင်တာနက်ပေါ် လွှင့်တင်နည်း လမ်းညွှန် (Vercel)

This application (**StickerCraft & GIF Studio**) is deployed on **Vercel** (frontend + serverless API). Production: https://sticker-craft-amber.vercel.app

---

## ⚡ Deploy to Vercel

Vercel is the fastest and easiest platform for deploying Vite/React applications.

### အဆင့်များ (Steps):
1. **GitHub သို့ ကုဒ်များ Push လုပ်ပါ (Push to GitHub)**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit for StickerCraft Studio"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO_NAME>.git
   git push -u origin main
   ```

2. **Vercel သို့ သွားပါ (Go to Vercel)**:
   - [vercel.com](https://vercel.com) သို့ သွားပြီး Login ဝင်ပါ။
   - **Add New Project** ကို နှိပ်ပြီး သင်၏ GitHub repository ကို ရွေးချယ်ပါ။

3. **Build Settings**:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - (Project ထဲတွင် `vercel.json` ဖိုင် ပါဝင်ပြီးဖြစ်သောကြောင့် အလိုအလျောက် သတ်မှတ်ပေးပါမည်)

4. **Environment Variables**:
   - `GEMINI_API_KEY`: သင်၏ Gemini API Key ထည့်သွင်းပါ (optional for AI generation)

5. **Deploy**:
   - **Deploy** ခလုတ်ကို နှိပ်လိုက်သည်နှင့် ၁ မိနစ်အတွင်း live URL တစ်ခု ချက်ချင်း ရရှိပါမည်။

---

## 🛠 Local Development & Testing

```bash
# Dependencies သွင်းရန်
npm install

# Local Dev Server စတင်ရန်
npm run dev

# Production Build စစ်ဆေးရန် (No Errors)
npm run build
```
