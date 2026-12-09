# CodeSaathi AI 2.0

Bilingual developer workspace by Ashutosh Kamat, upgraded from the supplied project. React + Vite, Express, built-in Node SQLite, Gemini. Existing debugger panels, diff, snippet save, report downloads, image follow-ups, code upload, and chat features remain in the source. The legacy debugger is available at `/classic-debugger`.

## MacBook setup (Apple Silicon or Intel)

1. Extract this ZIP. Open the extracted **CodeSaathi-AI** folder in VS Code, then Terminal → New Terminal. Install Node.js 22.13 or newer (Node 22 LTS recommended) if necessary. On Mac with Homebrew:

   ```bash
   brew install node@22
   export PATH="$(brew --prefix node@22)/bin:$PATH"
   node -v
   npm -v
   ```

2. Install from the included lockfile. Internet is required:

   ```bash
   npm ci
   cp .env.example .env
   open -e .env
   ```

3. For live AI features, get a Gemini API key at https://aistudio.google.com/apikey and paste it into the `.env` file on the `GEMINI_API_KEY=` line. The default model name is inherited from your project and was not verified against the live API; select an available text-and-image model in your AI Studio account if the model is unavailable. Never put the key in `src`, a `VITE_` variable, or GitHub. Save the file.

4. Start both frontend and backend:

   ```bash
   npm run dev
   ```

   Open http://localhost:5173 in a browser. Backend health: http://localhost:3001/api/health. If a port is occupied, stop the previous process (Ctrl+C in its terminal). Keep the dev terminal running. The Vite proxy assumes backend port 3001.

5. Register an account. Login, profile, saved snippets and database do not need Gemini. AI review, screenshot analysis and chat require a working key and model. Logged-in users have saved history; guests can use AI without persistent history.

## Optional Google Sign-In

In Google Cloud Console (https://console.cloud.google.com/), configure the OAuth consent screen and create an OAuth **Web application** client. Add `http://localhost:5173` as an authorized JavaScript origin and `http://localhost:5173/api/auth/google/callback` as an authorized redirect URI. Add your Google OAuth Client ID and secret to `.env`. If your consent screen is in testing, add your Google account as a test user. Restart the server. Google OAuth uses state, PKCE and verified email. For safety, an existing password account with the same email is not automatically merged with a new Google identity; use the original sign-in method. Account linking UI is not implemented.

## Optional forgot password email

Set SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS and SMTP_FROM in `.env` using your email provider's SMTP credentials. For example, with Gmail SMTP (if your account supports app passwords), use `smtp.gmail.com`, port `587`, `SMTP_SECURE=false`, your Gmail address and an app password, not your main Google password. Restart the server. Forgot Password sends a one-time, 30-minute link to the account email and revokes all sessions when reset. No fake reset emails are generated when SMTP is absent.

## Production build / test commands

```bash
npm run test:core     # dependency-free backend core checks
npm run check:source  # local imports and JS syntax
npm test             # original and added Vitest tests; requires npm ci
npm run build        # Vite production bundle
npm start            # serves built files + API on port 3001
```

For local production preview, after the build, use `APP_BASE_URL=http://localhost:3001 GOOGLE_CALLBACK_URL=http://localhost:3001/api/auth/google/callback npm start` and open http://localhost:3001. Update the Google redirect URI too if testing OAuth on that port. Do not set `NODE_ENV=production` on plain HTTP; production cookie security expects HTTPS. For real deployment set HTTPS URL, `NODE_ENV=production`, explicit origins and a persistent writable volume for SQLite. Use `TRUST_PROXY=true` only if exactly one trusted reverse proxy is in front. The inherited Vercel configuration is retained for compatibility, but `/tmp` databases in serverless functions are not durable and platform upload/time limits may be lower than the app limits; use a persistent Node host for real accounts/history. Public deployment should add authenticated AI quotas, monitoring, backups, email verification, and a security review. Local guest AI is retained; do not expose the API publicly without abuse protection.

## Data and privacy

SQLite is created automatically in `data/codesaathi.db`. Stop the app before copying the database or use a SQLite-safe backup. Password hashes and session/reset token hashes are stored, not plaintext passwords or raw tokens. The server sends code, chat and uploaded screenshots to Gemini; signed-in users' analysis text and conversations are retained locally. Raw screenshot bytes are not saved in history. Do not upload confidential code, personal data, or credentials. AI-generated fixes, security scores and tests are suggestions; independently inspect and run them in a trusted environment. The app does not execute submitted code or generated tests on its server.

See TEST-REPORT.md for verified results and limitations. `README-LEGACY.md` contains the original project documentation for reference; this README supersedes its installation and deployment guidance.
