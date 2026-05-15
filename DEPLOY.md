# Fleet Management — Deployment Guide

Complete step-by-step guide to deploy on **Vercel + Turso** (free tier, 24/7 access).

---

## Prerequisites

- GitHub account
- Turso account (free): https://turso.tech
- Vercel account (free): https://vercel.com

---

## Step 1 — Create GitHub Repository

```bash
# In the project folder (C:\Users\tariq\fleet-management)
# Option A: using gh CLI (already downloaded to %TEMP%\gh_cli\bin\gh.exe)
%TEMP%\gh_cli\bin\gh.exe auth login
%TEMP%\gh_cli\bin\gh.exe repo create fleet-management --private --source=. --push

# Option B: manually via GitHub website
# 1. Go to https://github.com/new
# 2. Name: fleet-management  (keep Private)
# 3. Do NOT add README or .gitignore
# 4. Copy the SSH/HTTPS remote URL, then:
git remote add origin https://github.com/YOUR_USERNAME/fleet-management.git
git push -u origin master
```

---

## Step 2 — Create Turso Database

Turso CLI does NOT have a Windows binary. Use one of these options:

### Option A: Turso Web Dashboard (Easiest)
1. Go to https://app.turso.tech and sign in / sign up
2. Click **"Create Database"**
3. Name: `fleet-management-db`, Region: `fra1` (Frankfurt) or closest to UAE
4. After creation, click the database → **"Generate Token"** → copy the token
5. Also copy the database URL (starts with `libsql://...`)

### Option B: WSL (if Ubuntu installed)
```bash
wsl
curl -sSfL https://get.tur.so/install.sh | bash
turso auth login
turso db create fleet-management-db --location fra1
turso db show fleet-management-db   # copy the URL
turso db tokens create fleet-management-db  # copy the token
```

---

## Step 3 — Seed the Turso Database

Once you have `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`:

```powershell
# In C:\Users\tariq\fleet-management
$env:TURSO_DATABASE_URL = "libsql://fleet-management-db-YOUR_USERNAME.turso.io"
$env:TURSO_AUTH_TOKEN   = "YOUR_TOKEN_HERE"

npx prisma migrate deploy
npm run seed
```

This will create all tables and fill them with the 30 vehicles, 25 drivers, and sample data.

---

## Step 4 — Deploy to Vercel

### Option A: Vercel CLI (already installed)
```powershell
cd C:\Users\tariq\fleet-management
vercel login
vercel --prod
```
During setup answer:
- Link to existing project? **No**
- Project name: **fleet-management**
- Framework: **Next.js** (auto-detected)

### Option B: Vercel Web Dashboard (Easiest)
1. Go to https://vercel.com/new
2. Connect GitHub → import `fleet-management` repo
3. Framework preset: **Next.js** (auto-detected)
4. Click **"Add Environment Variables"** and add all 5 below

---

## Step 5 — Set Environment Variables in Vercel

Go to Vercel Dashboard → Your Project → **Settings** → **Environment Variables**

Add these 5 variables (all environments: Production, Preview, Development):

| Key | Value |
|-----|-------|
| `TURSO_DATABASE_URL` | `libsql://fleet-management-db-YOUR_USERNAME.turso.io` |
| `TURSO_AUTH_TOKEN` | `your-turso-token` |
| `ADMIN_USERNAME` | `admin` |
| `ADMIN_PASSWORD` | `Fleet@2024` (or change it) |
| `AUTH_SECRET` | any long random string e.g. `adure-fleet-2024-xK9mP2qR7nW3` |

After adding variables → click **"Redeploy"**.

---

## Step 6 — Verify Deployment

1. Open your Vercel URL (e.g. `https://fleet-management-xyz.vercel.app`)
2. Login with `admin` / `Fleet@2024`
3. Check Dashboard loads with all data
4. Test Arabic/English toggle
5. Test adding a fuel record

---

## Credentials Summary

| Item | Value |
|------|-------|
| Login username | `admin` |
| Login password | `Fleet@2024` |
| Database | Turso (cloud SQLite, free tier) |
| Hosting | Vercel (free tier, 100GB bandwidth/month) |

---

## Troubleshooting

**"Database not found" error after deploy:**
- Make sure you ran `npx prisma migrate deploy` with Turso env vars set (Step 3)
- Verify the TURSO_DATABASE_URL starts with `libsql://` not `https://`

**"Unauthorized" error:**
- Double-check ADMIN_USERNAME and ADMIN_PASSWORD match what you set in Vercel

**Data is missing after deploy:**
- You need to run the seed script once with Turso env vars (Step 3)
- The seed script only needs to run once; Turso keeps data permanently

**Build fails on Vercel:**
- Check Vercel build logs for the error
- Most common cause: missing environment variable

---

## Local Development (after deployment)

The app auto-detects environment:
- Local (`npm run dev`): uses `dev.db` SQLite file
- Production (Vercel): uses Turso cloud database

To run locally: just `npm run dev` — no env vars needed.
