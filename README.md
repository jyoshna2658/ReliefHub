# ReliefHub - Emergency Resource Coordination Platform (SDG 11 & SDG 13)

ReliefHub is a full-stack emergency resource coordination platform designed for floods and storms, connecting citizens in disaster zones with relief organizations, NGOs, and field volunteers.

---

## Architecture & Technology Stack

- **Frontend**: React 18 (Vite) + Tailwind CSS + Leaflet (OpenStreetMap) + Lucide Icons + `idb` (IndexedDB for offline PWA).
- **Backend**: Node.js + Express + Socket.IO (for real-time updates) + Multer.
- **Database**: Prisma ORM with dual-engine support:
  - **Local Development**: SQLite (zero-setup `dev.db`).
  - **Production Deployment**: PostgreSQL (configured via `DATABASE_URL`).
- **Unified Single-Service Host**: Express serves both the REST API, WebSocket server, static uploads, and the built React SPA (`client/dist`). The entire application runs on a single port / URL.
- **Storage Adapter**: Pluggable storage interface (`localStorageAdapter` for disk storage with instant switch to AWS S3 or Cloudinary).
- **External Services**: Abstracted behind clean adapter interfaces with fully functional in-memory mocks:
  - Twilio SMS
  - Speech-to-Text (Whisper / Google Cloud Speech)
  - Social Media Disaster Feed
  - Weather & Flood Warning Advisories

---

## Quick Start (Local Development)

### Prerequisites
- Node.js 18+ (tested on Node v20/v26)
- npm 9+

### 1. Install Dependencies
```bash
npm run install:all
```
*(Or `npm install --prefix server` and `npm install --prefix client`)*

### 2. Setup Database & Seed Initial Data
```bash
npm run db:setup
npm run db:seed
```
This automatically configures Prisma for local SQLite (`dev.db`), generates the Prisma Client, pushes schema tables, and seeds the simulated flood in Chennai with 40 requests, 10 resources, 5 volunteers, and 3 flood zones.

### 3. Build & Run
```bash
npm run build
npm start
```

Open your browser at:
👉 **`http://localhost:5000`**

---

## Pre-Seeded Demo Accounts

You can test all 4 roles instantly using the **"Demo Roles"** button in the top navigation bar:

| Role | Email / Phone | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Citizen** | `citizen@reliefhub.org` / `+919840111111` | `relief123` | 1-Tap Big Red SOS, Tamil/English toggle, needs selector, 60s voice note, offline sync, household profile, live tracking, "I'm safe" |
| **Volunteer** | `volunteer@reliefhub.org` / `+919840222222` | `relief123` | Task list, status updater, live GPS broadcasting, completion proof photo upload |
| **Coordinator** | `coordinator@reliefhub.org` / `+919840333333` | `relief123` | Interactive live Leaflet map, priority queue, 1-click resource matching, state machine verification, privacy audit log |
| **Admin** | `admin@reliefhub.org` / `+919840444444` | `relief123` | Disaster simulator engine, CSV export, full platform oversight |

---

## Replacing Mock Adapters with Real Production Keys

All external service adapters are organized in `server/src/adapters/` behind uniform interfaces:

### 1. SMS (Twilio) Adapter (`server/src/adapters/smsAdapter.js`)
To switch from mock logging to real Twilio SMS:
1. Run: `npm install twilio --prefix server`
2. Set environment variables in `.env`:
   ```env
   TWILIO_ACCOUNT_SID=your_account_sid
   TWILIO_AUTH_TOKEN=your_auth_token
   TWILIO_PHONE_NUMBER=+1234567890
   ```
3. In `server/src/adapters/smsAdapter.js`, replace `sendSms` implementation:
   ```javascript
   const twilio = require('twilio')(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
   await twilio.messages.create({
     to,
     from: process.env.TWILIO_PHONE_NUMBER,
     body
   });
   ```

### 2. Speech-to-Text Adapter (`server/src/adapters/speechToTextAdapter.js`)
To switch to OpenAI Whisper:
1. Run: `npm install openai --prefix server`
2. Set environment variable: `OPENAI_API_KEY=your_key`
3. Call `openai.audio.transcriptions.create({ file, model: 'whisper-1' })`.

### 3. Storage Adapter (`server/src/adapters/storageAdapter.js`)
To switch from local disk uploads to AWS S3:
1. Run: `npm install @aws-sdk/client-s3 --prefix server`
2. Set environment variables:
   ```env
   STORAGE_TYPE=s3
   AWS_ACCESS_KEY_ID=your_access_key
   AWS_SECRET_ACCESS_KEY=your_secret_key
   AWS_REGION=us-east-1
   AWS_S3_BUCKET=your_s3_bucket_name
   ```

### 4. Weather Adapter (`server/src/adapters/weatherAdapter.js`)
To switch to OpenWeatherMap or IMD (India Meteorological Department):
1. Set `OPENWEATHER_API_KEY=your_key`
2. Fetch live precipitation and alerts from `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&appid=${API_KEY}`.

---

## Step-by-Step Render Deployment Guide

ReliefHub includes a complete **`render.yaml`** blueprint for 1-click deployment on [Render](https://render.com).

### Option A: 1-Click Blueprint (Recommended)
1. Fork or push this repository to GitHub.
2. In your Render Dashboard, click **New +** &rarr; **Blueprint**.
3. Connect your repository. Render will automatically detect `render.yaml` and provision:
   - A managed **PostgreSQL database** (`reliefhub-db`).
   - A Node.js **Web Service** running the unified single-service container.
4. Render will inject `DATABASE_URL` directly into the web service. During build, `prepare-db.js` automatically configures Prisma to use the PostgreSQL provider and pushes the schema.

### Option B: Manual Web Service Setup on Render
1. Create a new **PostgreSQL** database on Render and copy the **Internal Database URL**.
2. Create a new **Web Service** connected to your repository.
3. Configure the following build & start settings:
   - **Environment**: `Node`
   - **Build Command**: `npm run install:all && npm run build`
   - **Start Command**: `npm run start`
4. Add the following **Environment Variables**:
   - `NODE_ENV`: `production`
   - `DATABASE_URL`: *(Paste your Render PostgreSQL Internal Connection String)*
   - `JWT_SECRET`: *(A random 64-character secret key)*
   - `STORAGE_TYPE`: `local`
   - `PORT`: `10000`

---

## Docker Deployment
Build and run using the included multi-stage `Dockerfile`:
```bash
docker build -t reliefhub .
docker run -p 5000:5000 -e DATABASE_URL="file:./dev.db" reliefhub
```
