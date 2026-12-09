# CodeSaathi AI

A modern, dark-themed AI debugging, security audit, and bilingual (**English + हिन्दी**) code review dashboard powered by **React**, **Node.js (Express)**, and the **Google Gemini API (`@google/genai`)**.

---

## Features

- **Code Editor with Line Numbers**: Powered by CodeMirror 6 with syntax highlighting, active line indicators, and real-time AI error/warning line highlighting.
- **Multi-Language Support**: Supports **JavaScript**, **Python**, and **Java**, with realistic buggy sample snippets for instant testing.
- **AI Error Detection & Line Highlighting**: Detects syntax, logic, runtime, security, and quality issues with clickable line references that highlight and scroll directly to the affected line in the editor.
- **Automatic Code Correction**: Generates a complete, fixed version of the code with one-click **Apply Fix to Editor** and **Copy Fix** actions.
- **Bilingual Explanations (English & हिन्दी)**: Every summary, root-cause explanation, issue breakdown, security finding, and test description is provided in both English and natural Hindi (Devanagari), with `EN + हिन्दी`, `English`, and `हिन्दी` view toggles.
- **Original vs. Corrected Code Comparison**: Interactive **Split** (side-by-side) and **Unified** diff views with line numbers and `+added / -removed` stats.
- **Security & Code Quality Analysis**: Computes security posture & quality scores (0–100), quality grade (`A`–`F`), complexity, readability/maintainability/reliability metrics, CWE-tagged security findings, and remediation steps.
- **Automated Unit Test Generation**: Generates idiomatic unit tests (**Vitest/Jest**, **pytest**, **JUnit 5**) with structured test case breakdowns and copy/download actions.

---

## Security & Reliability Guarantees

- **Server-Side API Key Isolation**: `GEMINI_API_KEY` is read strictly on the Node.js server (`process.env.GEMINI_API_KEY`) and is never exposed in the React client bundle or API responses.
- **Zero Untrusted Code Execution**: All analysis and test generation is strictly static via the Gemini API. User code is never executed via `eval`, `vm`, or child processes.
- **No Faked AI Results**: If `GEMINI_API_KEY` is missing or Gemini is unavailable, the backend returns an explicit error (`503` / `502` / `429`) rather than fabricating placeholder AI responses.
- **Hardened Express Middleware**: Includes `helmet` headers, CORS allowlisting, JSON body size limits (`256kb`), and per-minute API rate limiting.

---

## Project Structure

```text
Codesaathi/
├── api/
│   ├── analyze.js          # Vercel Serverless Function for POST /api/analyze
│   └── health.js           # Vercel Serverless Function for GET /api/health
├── server/
│   ├── app.js              # Express app factory (security, CORS, routes, error handler)
│   ├── config.js           # Server environment & language configuration
│   ├── index.js            # Local Node.js server entrypoint
│   ├── routes/analyze.js   # /api/health and /api/analyze handlers
│   ├── services/geminiService.js  # @google/genai client, JSON schema, normalization
│   └── utils/validation.js # Request validation & line/score clamping
├── src/
│   ├── components/         # React dashboard UI components
│   ├── data/samples.js     # Preloaded JavaScript, Python & Java samples
│   ├── services/api.js     # Frontend API client with timeout handling
│   ├── utils/diff.js       # LCS line-by-line diff engine (Split & Unified)
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── tests/
│   ├── client/             # Diff engine & React UI tests
│   └── server/             # Validation, Gemini service & Express API tests
├── .env.example
├── .gitignore
├── package.json
├── vercel.json
└── vite.config.js
```

---

## Getting Started Locally

### 1. Prerequisites

- **Node.js** `>= 20.0.0`
- **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and add your Gemini API key:

```bash
cp .env.example .env
```

Edit `.env`:

```env
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=3001
```

### 4. Run Locally (Frontend + Backend)

```bash
npm run dev
```

- **Frontend (Vite + React)**: `http://localhost:5173`
- **Backend API (Node.js + Express)**: `http://localhost:3001` (proxied automatically via `/api`)

### 5. Run Unit Tests & Production Build

```bash
npm test
npm run build
```

---

## Deploying to Vercel

This project is preconfigured for Vercel (`vercel.json` + `api/health.js` + `api/analyze.js`):

1. Push this repository to GitHub/GitLab/Bitbucket (`.env` is ignored via `.gitignore`).
2. Import the project in **Vercel**.
3. In **Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` = your Google Gemini API key
   - *(Optional)* `GEMINI_MODEL` = `gemini-3.5-flash-lite`
4. Deploy! Vercel builds the React SPA into `dist/` and deploys `api/*.js` as Node.js Serverless Functions.

---

## API Reference

### `GET /api/health`

Returns server status, model name, supported languages, and whether `GEMINI_API_KEY` is configured on the server.

### `POST /api/analyze`

Request body:

```json
{
  "language": "python",
  "code": "def avg(nums):\n    return sum(nums) / len(nums)"
}
```

Returns structured JSON containing `summary`, `issues`, `correctedCode`, `fixHighlights`, `securityAnalysis`, `qualityAnalysis`, and `tests`.
