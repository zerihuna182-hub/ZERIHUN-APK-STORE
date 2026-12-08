# ZERIHUN APK STORE — Complete Deployment & Build Guide

This repository contains:
1. **React + TypeScript + PWA Frontend** (`/src`, `vercel.json`, `vite.config.ts`)
2. **Cloudflare Worker + R2 + D1 API** (`/cloudflare-worker`, `/functions/api/[[route]].ts`, `schema.sql`)
3. **Node / Express Full-Stack Server** (`/server.ts`, `/server/*`)
4. **Native Kotlin + Jetpack Compose Android Companion App** (`/android-companion`)

---

## PART A — VERCEL FRONTEND + CLOUDFLARE WORKER + R2 DEPLOYMENT

### Step 1: Create Cloudflare R2 Bucket & D1 Database

1. Create the R2 bucket in Cloudflare Dashboard → **R2 Object Storage**:
   - Bucket name: `zerihun-apk-store`
2. Create the D1 database and apply the schema:
   ```bash
   npx wrangler d1 create zerihun-apk-db
   # Update database_id in cloudflare-worker/wrangler.toml and root wrangler.toml
   npx wrangler d1 execute zerihun-apk-db --remote --file=./schema.sql
   ```

### Step 2: Deploy the Standalone Cloudflare Worker API

1. Open `cloudflare-worker/wrangler.toml` and set `ALLOWED_ORIGINS` to your exact Vercel domain (for example, `https://zerihun-apk-store.vercel.app`):
   ```toml
   [vars]
   ALLOWED_ORIGINS = "https://zerihun-apk-store.vercel.app"
   ```
2. Set Worker secrets securely via Wrangler (never commit secrets):
   ```bash
   cd cloudflare-worker
   npm install
   npx wrangler secret put SESSION_SECRET
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler deploy
   ```
3. Note the deployed Worker URL, e.g.:
   `https://zerihun-apk-store-api.<your-account>.workers.dev`

### Step 3: Deploy the Frontend (and Built-in API Fallback) to Vercel

1. Push this repository to **GitHub**.
2. In **Vercel → Add New → Project**, import the repository.
3. Vercel automatically detects `vercel.json`:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Under **Vercel → Settings → Environment Variables**, configure:
   - **Option A (Recommended — Vercel + Cloudflare Worker + Persistent R2 Storage)**:
     - `VITE_API_BASE_URL` = `https://zerihun-apk-store-api.<your-account>.workers.dev` (no trailing slash)
     - Set `ADMIN_PASSWORD` and `SESSION_SECRET` as secrets on your **Cloudflare Worker** (`npx wrangler secret put ADMIN_PASSWORD`).
   - **Option B (Vercel-Only Serverless `/api` Mode)**:
     - Leave `VITE_API_BASE_URL` empty — `vercel.json` routes `/api/*` directly to `/api/index.ts`.
     - Add `ADMIN_PASSWORD` in **Vercel → Settings → Environment Variables** (plus optional `SESSION_SECRET`, minimum 16 characters).
     - Note: Vercel serverless functions use ephemeral `/tmp` storage and a 4.5 MB upload limit, so Option A (Cloudflare R2) is required for persistent 250 MB APK uploads.
5. Redeploy after changing any Environment Variable so Vercel injects the updated configuration. All client routes (`/apps`, `/apps/:id`, `/developers/:slug`, `/support`, `/admin`) resolve cleanly on refresh via `vercel.json` rewrites.

> **Alternative**: If you prefer hosting both frontend and `/functions/api/[[route]].ts` together on **Cloudflare Pages**, leave `VITE_API_BASE_URL` empty and deploy via Cloudflare Pages (`npm run build` → `dist`) with `APK_BUCKET`, `DB`, and `ADMIN_PASSWORD` configured.

---

## PART B & C — ANDROID COMPANION APP (KOTLIN + JETPACK COMPOSE)

Location: `/android-companion`
Package ID: `com.zerihun.apkstore`

### Step 1: Configure Production API URL

Open `/android-companion/app/build.gradle.kts` and set `API_BASE_URL` to your HTTPS production API domain (Cloudflare Worker or Cloudflare Pages URL):
```kotlin
buildConfigField("String", "API_BASE_URL", "\"https://zerihun-apk-store-api.your-subdomain.workers.dev\"")
```
The app enforces **HTTPS-only** traffic via `res/xml/network_security_config.xml` (`cleartextTrafficPermitted="false"`).

### Step 2: Generate a Release Signing Keystore

Run `keytool` (included with JDK 17+) to generate a private release keystore outside source control:
```bash
keytool -genkey -v \
  -keystore zerihun-release.jks \
  -alias zerihun_key \
  -keyalg RSA -keysize 2048 -validity 10000
```

Configure signing credentials in `/android-companion/keystore.properties` (never commit this file):
```properties
storeFile=../zerihun-release.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=zerihun_key
keyPassword=YOUR_KEY_PASSWORD
```

### Step 3: Build a Signed Release APK

From `/android-companion` (or inside **Android Studio → Build → Generate Signed Bundle / APK**):
```bash
cd android-companion
./gradlew assembleRelease
```
The signed APK is output at:
`android-companion/app/build/outputs/apk/release/app-release.apk`

### Step 4: Test on a Physical Android Device

1. Enable **Developer Options → USB Debugging** on your Android phone.
2. Connect via USB and verify device detection:
   ```bash
   adb devices
   ```
3. Install the signed APK:
   ```bash
   adb install -r android-companion/app/build/outputs/apk/release/app-release.apk
   ```
4. Launch **ZERIHUN APK STORE**, verify the catalog loads from your HTTPS API, test search/category filters, open an app detail screen with screenshots, and test APK download + Android package installer prompt (granting *Install unknown apps* when prompted by Android).
