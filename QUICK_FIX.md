# 🚨 QUICK FIX: Environment Variables for Production Builds

## The Problem
Your `.env.local` file at the root level is **NOT automatically included** in Expo production builds. This causes the app to crash on real phones because environment variables are undefined.

## ✅ SOLUTION (3 Steps)

### Step 1: Install dotenv (if not already installed)
```bash
cd taskclarify-mobile
npm install dotenv --save-dev
```

### Step 2: Set EAS Secrets (REQUIRED for Production)
```bash
# Make sure you're in taskclarify-mobile directory
cd taskclarify-mobile

# Login to EAS (if not already)
npx eas login

# Set your secrets (replace with your actual values from .env.local)
npx eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value "YOUR_SUPABASE_URL"
npx eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "YOUR_SUPABASE_KEY"  
npx eas secret:create --scope project --name EXPO_PUBLIC_GROQ_API_KEY --value "YOUR_GROQ_KEY"

# Verify secrets are set
npx eas secret:list
```

### Step 3: Rebuild Your App
```bash
# Build preview build
npx eas build --profile preview --platform android

# OR for iOS
npx eas build --profile preview --platform ios
```

## 🔍 How to Get Your Values

Open your `.env.local` file at the root and copy the values:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
EXPO_PUBLIC_GROQ_API_KEY=your-groq-api-key-here
```

## ⚡ Why This Happens

- **Expo Go/Dev Client:** Reads `.env.local` automatically during development
- **Production Builds:** Environment variables must be set via EAS Secrets or `eas.json`
- **The Fix:** EAS Secrets inject variables at build time, making them available in the production app

## ✅ After Following These Steps

1. ✅ Environment variables will be included in production builds
2. ✅ App won't crash on real phones
3. ✅ All API calls will work correctly

## 🆘 Still Crashing?

1. **Check if secrets are set:**
   ```bash
   npx eas secret:list
   ```

2. **Verify .env.local format:**
   - Variables must start with `EXPO_PUBLIC_`
   - No spaces around `=`
   - Values should be in quotes if they contain special characters

3. **Rebuild after setting secrets:**
   - Old builds don't have the secrets
   - You MUST rebuild after setting secrets

4. **Check build logs:**
   - Look for environment variable warnings
   - Make sure secrets were injected

---

**That's it!** Follow these 3 steps and your production builds will have environment variables. 🚀
