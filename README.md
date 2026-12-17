# Nemo — your AI money companion

Nemo is a mobile personal-finance companion. You tell it about your month by voice, by tapping, or by uploading a bank statement. It then shows what is safe to spend, keeps budgets and goals on track, and answers money questions using your real numbers.

```
mobile/   React Native + Expo (SDK 58, Expo Router, Reanimated 4)
backend/  Node.js + Express 5 + MongoDB (Mongoose) + Google Gemini
render.yaml  One-click Render Blueprint for the API
```

## What's inside

| Area | Highlights |
| --- | --- |
| **Nemo the character** | Drawn in SVG, so every part moves. It blinks at random, breathes and floats. It has 9 moods (happy, thinking, proud, worried, celebrating, curious, calm, listening, sleepy). It waves, moves its mouth while text-to-speech plays, shows sound rings while the mic records, and giggles when tapped. Its mood on the dashboard follows your money health. |
| **Onboarding** | Three paths, which you can mix: **voice** (Nemo asks each question aloud, you answer, Gemini fills the fields and you fix anything wrong), **statement upload**, or **manual** (five short screens). Each section saves as soon as it's done, so you can leave and resume later. A review screen lets you edit any section. |
| **Bank statement** | Pick a PDF, preview it, and watch live processing steps. Gemini reads the document and extracts each transaction's date, description, amount and type, then categorises it. You review and edit every row before import. Clear errors appear for password-protected, unreadable or non-statement files. Monthly averages fill in your planned income and expenses. |
| **Dashboard** | Safe to spend, as a total and per day. Income, spent and left, each labelled **Estimate**, **Recorded** or **Calculated**. Also: an explainable money-health score, a spending donut, goals, recent activity and Nemo's insights. |
| **Money management** | Add, edit and delete income and expenses. Filter by period (this month, last month, 3 months, all), by type and by category. Manage multiple income sources with pay frequency. Set an overall monthly budget plus per-category limits. Create savings goals with deadlines and add money to them. |
| **AI conversations** | Gemini with function calling, grounded in a live snapshot of your finances. Nemo can **act**: log expenses, update income, set budgets, create goals, add money to goals, look up past transactions and check whether something is affordable. Replies show which actions were taken, carry a mood and suggest follow-up questions. It also offers voice input, optional spoken replies, conversation history (open, continue, delete) and long-term memory of your preferences. |
| **Creative extras** | **"Can I afford it?"**: a deterministic check that shows the impact on your daily allowance and the delay to your next goal. **Paycheck split**: your plan compared with the 50/30/20 guideline. Confetti and a celebrating Nemo when a goal is reached. |
| **Notifications** | Spending alerts at 80% and 100% of a budget. Weekly budget check-ins and goal reminders, a monthly summary, and an in-app inbox. On-device scheduled reminders work even with the app closed. Tapping a notification opens the relevant screen. Each type can be turned on or off. |
| **Settings** | Profile and financial info (reusing the onboarding forms), notification preferences with a test button, conversation history, privacy information, Nemo's memory (view and clear), password change, account deletion and log out. |

### Trust by design
- Nemo's figures come from a **deterministic snapshot** computed on the server ([backend/src/services/finance/snapshot.js](backend/src/services/finance/snapshot.js)). The AI receives these numbers and is told never to invent figures.
- Every number shows where it came from: **Estimate** (entered by you), **Recorded** (real transactions) or **Calculated**.
- Nemo never moves money. Statement PDFs are not stored.

## Run locally

**Requirements:** Node 22 or later, a MongoDB connection string (Atlas or a local `mongodb://127.0.0.1:27017/nemo`), and a Gemini API key.

```bash
# 1. API
cd backend
cp .env.example .env          # then fill MONGODB_URI, JWT_SECRET, GEMINI_API_KEY
npm install
npm run dev                   # http://localhost:4000/api/health

# 2. App
cd ../mobile
cp .env.example .env          # EXPO_PUBLIC_API_URL=http://<your-LAN-IP>:4000 for a real phone
npm install
npx expo start                # scan the QR code with Expo Go, or press "a" for Android
```

Generate a realistic demo statement with `cd backend && npm run sample-statement`. It writes `backend/samples/sample-statement.pdf`. Copy it to your phone and upload it in the app.

## Deploy the API on Render

1. Push this repo to GitHub.
2. In Render, go to **New + → Blueprint** and select the repo. Render reads [render.yaml](render.yaml).
3. When prompted, enter `MONGODB_URI` (MongoDB Atlas) and `GEMINI_API_KEY`. `JWT_SECRET` is generated automatically.
4. When it's live, check `https://<your-service>.onrender.com/api/health`.

On Render's free tier the server sleeps when idle. The first request after a pause can take about 30 seconds. The app shows a friendly "waking up" message, and reminders are also scheduled on the device.

## Build the Android APK

```bash
cd mobile
npx eas-cli@latest login
npx eas-cli@latest init                # links the project and adds the EAS projectId (enables push)
# set your Render URL in eas.json → build.preview.env.EXPO_PUBLIC_API_URL
npx eas-cli@latest build -p android --profile preview
```

## API overview

All routes are under `/api`. Everything except auth and health needs `Authorization: Bearer <token>`.

| Method & path | Purpose |
| --- | --- |
| `POST /auth/signup`, `POST /auth/login` | Create an account or sign in (JWT) |
| `GET/PATCH /me`, `POST /me/password`, `DELETE /me/memory`, `DELETE /me` | Account, notification preferences, push token, memory, deletion |
| `GET/PATCH /profile`, `POST /profile/complete`, `PATCH /budget` | Financial profile, onboarding progress, budgets |
| `GET /snapshot`, `POST /afford` | Dashboard figures, health score and insights; affordability check |
| `GET/POST /transactions`, `GET /transactions/breakdown`, `PATCH/DELETE /transactions/:id` | Income and expenses |
| `GET/POST /goals`, `PATCH/DELETE /goals/:id`, `POST /goals/:id/contribute` | Savings goals |
| `POST /statements`, `GET /statements/:id`, `POST /statements/:id/import` | Statement upload, processing status, reviewed import |
| `POST /nemo/chat`, `GET/DELETE /nemo/conversations[/:id]` | AI chat with tool use; conversation history |
| `POST /nemo/voice-onboarding`, `POST /nemo/transcribe` | Voice understanding |
| `GET /notifications`, `POST /notifications/read`, `POST /notifications/test` | In-app inbox and push |
