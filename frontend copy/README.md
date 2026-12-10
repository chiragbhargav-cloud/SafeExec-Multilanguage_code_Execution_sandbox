# SafeExec frontend

React and Tailwind CSS frontend for `Progress_9_Backend_Final`.

## Run locally

1. Start the backend with its usual environment configured.
2. In this folder, install dependencies and start Vite:

   ```sh
   npm install
   npm run dev
   ```

The frontend uses the deployed Render backend by default:

```text
https://safeexec-multilanguage-code-execution-ck4t.onrender.com
```

For a different backend, set `VITE_API_URL` in a `frontend/.env` file:

```env
VITE_API_URL=http://localhost:5000
```

Vite also proxies `/user`, `/problem`, `/submission`, and `/assistant` requests to the same backend during local development. You can override the development proxy with `API_PROXY_TARGET`:

```env
API_PROXY_TARGET=http://localhost:5000
```

The app uses the backend's HTTP-only `token` cookie for authenticated requests. Sign-in, registration, profile, problem browsing, code runs, submissions, and submission history use the backend API. The profile's streak is calculated from submission dates.

For the problem-aware chat, set `GEMINI_API_KEY` in the backend's local `.env` file. Never put this key in frontend code or a frontend `.env`; the authenticated `/assistant/chat` endpoint calls Gemini server-side. If a problem has a `videoSolution` URL, the problem view links to that YouTube video; otherwise it offers a YouTube search for a walkthrough.
