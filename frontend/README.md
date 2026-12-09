# SafeExec frontend

React and Tailwind CSS frontend for `Progress_9_Backend_Final`.

## Run locally

1. Start the backend with its usual environment configured.
2. In this folder, install dependencies and start Vite:

   ```sh
   npm install
   npm run dev
   ```

Vite proxies `/user`, `/problem`, `/submission`, and `/assistant` requests to `http://localhost:3000` by default. If the backend listens on a different port, set `API_PROXY_TARGET` in a `frontend/.env` file, for example:

```env
API_PROXY_TARGET=http://localhost:5000
```

The app uses the backend's HTTP-only `token` cookie for authenticated requests. Sign-in, registration, profile, problem browsing, code runs, submissions, and submission history use the backend API. The profile's streak is calculated from submission dates.

For the problem-aware chat, set `GEMINI_API_KEY` in the backend's local `.env` file. Never put this key in frontend code or a frontend `.env`; the authenticated `/assistant/chat` endpoint calls Gemini server-side. If a problem has a `videoSolution` URL, the problem view links to that YouTube video; otherwise it offers a YouTube search for a walkthrough.
