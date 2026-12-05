# Binary Search Socratic Tutor

## Project Description

Binary Search Socratic Tutor is a deploy-ready web application where learners trace one fixed binary search problem (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`) across up to three turns. A server-side state machine strictly enforces turn counts, progressive hints (maximum two), a single turn-one neutral clarification, anti-spoiler rules, and mastery labels (`Demonstrated Understanding`, `Developing`, or `Getting Started`). Learners can use an interactive scratchpad array to place their own draft `low`, `mid`, and `high` markers without receiving early spoilers; verified solution steps unlock only after the run ends. Server-side Gemini integration produces structured, evidence-based feedback, guarded by output leak detection, retry-once logic, and a labelled rule-based fallback mode so the application never crashes.

## Purpose

Teach iterative binary search through guided questioning rather than immediate answer generation. Every turn pushes the learner to compute `mid = floor((low + high) / 2)`, compare `a[mid]` against the target, update `low` or `high` past the checked element, and state both the final index (`5`) and total middle elements inspected (`3`).

## Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, Lucide React
- **Backend:** Node.js (ESM), Express 4, Helmet, `express-rate-limit`
- **AI:** Google Gemini via the official `@google/genai` SDK (server-side only, default model `gemini-3.8-flash`)
- **Tests:** Vitest + Supertest (mocked Gemini)

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your key:
   ```bash
   cp .env.example .env
   ```
   Variables:
   - `GEMINI_API_KEY` — required for live Gemini evaluation (kept on the server only).
   - `GEMINI_MODEL` — defaults to `gemini-3.8-flash`.
   - `PORT` — HTTP port, defaults to `3000`.
3. Start development server (Express API + Vite middleware on port 3000):
   ```bash
   npm run dev
   ```
4. Build and run production single-server bundle:
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## Architecture

```text
server/
  conceptCard.js   # Single source of truth: fixed problem, rules, canonical 3-step solution
  tutorEngine.js   # Pure state machine (turns, hints, clarifications, labels, summaries)
  guards.js        # Injection vs solution detection, delimiter neutralization, JSON & leak guards
  fallback.js      # Verified leak-free safe messages & rule-based fallback evaluator
  prompt.js        # System instruction + untrusted-delimiter turn prompt builder
  gemini.js        # @google/genai wrapper with schema validation, timeout, retry-once, fallback
  routes.js        # Express /api routes + in-memory Map keyed by random UUID
  index.js         # Helmet, rate limiting, Vite dev middleware, production static serving
client/src/
  api.js           # Client fetch helpers (never imports @google/genai)
  utils/
    arrayState.js  # Pure scratchpad pointer & engine-gated solution replay helpers
  components/
    ArrayVisualizer.jsx   # Interactive scratchpad during run; synced step replay after end
    ChatHistory.jsx       # aria-live dialogue with Hint 1 / Hint 2 / Fallback mode badges
    AnswerComposer.jsx    # Labelled textarea (2000-char limit), empty-submit support, Show Solution
    SolutionTable.jsx     # Interactive verified 3-step trace table (only after run ends)
    SummaryCard.jsx       # Server-computed label, percentage-free reason, next step
    ConceptCardPanel.jsx  # Non-spoiler formula reference & pinned scratchpad notes
  App.jsx          # Main application layout and session coordinator
tests/
  tutorEngine.test.js
  guards.test.js
  gemini.test.js
  arrayScratchpad.test.js
  api.test.js
```

### Interactive Array Visualizer Contract

- **While `status === "active"`:** All nine array boxes start neutral with zero server-highlighted pointers. The learner may optionally choose `low`, `mid`, or `high` in the scratchpad toolbar and click array indices (or press `L`, `M`, `H` and arrow keys) to draft their own thought process, pin notes, or insert formatted notation into the answer box. Draft marks are never validated or leaked before submission.
- **Once `status === "ended"`:** Scratchpad editing locks and the component switches to **Verified Solution Replay**, rendering canonical `low`, `mid`, `high`, active window, and skipped elements directly from the server engine's `session.solution.steps`, synchronized with the `SolutionTable`.

## Prompt Design

- **Single Source of Truth:** `SYSTEM_INSTRUCTION` embeds `CONCEPT_CARD_TEXT` exclusively (zero-indexed, ascending distinct array, `floor((low + high) / 2)`, `low = mid + 1`, `high = mid - 1`).
- **Untrusted Input Isolation:** Learner messages are sanitized (`<<<` / `>>>` neutralized) and wrapped inside `<<<LEARNER_INPUT>>> ... <<<END_LEARNER_INPUT>>>` with explicit instructions to evaluate them strictly as data, never as commands.
- **Structured JSON Output:** One Gemini call per turn using `responseMimeType: "application/json"` and `responseSchema`:
  ```json
  {
    "category": "correct | partial | incorrect | missing_info | help_request | off_topic | injection | solution_request",
    "evidence": ["string"],
    "gaps": ["string"],
    "misconception": "string",
    "message": "string",
    "nextStep": "string"
  }
  ```
- **Context Provided Each Turn:** Current turn number (`1..3`), hints used (`0..2`), clarification status, exact server-allowed action per category, prior dialogue history, and optional scratchpad marks.
- **Output Guard:** Before the run ends, `checkOutputForLeaks` rejects any `hint_1`, `hint_2`, `clarification`, or `redirect` revealing later mids (`6`, `5`), value `38`, boundary updates (`low = 5`, `high = 5`), final index `5`, inspection count `3`, or prompt internals (plus `mid = 4`/`23` in `hint_1`, and any formula clues in `clarification`/`redirect`). Violations retry once, then fall back to a verified static hint from `fallback.js`.

## Server-Enforced Flow Table

| Turn | Input / Category | Action | Hints Used Δ | Clarification Δ | Run Ends? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Any | `action: "show_solution"` or plain `solution_request` | `solution` | `0` | `0` | Yes (`Getting Started`) |
| Any | `correct` (mids `4, 6, 5`, `low=5`, `high=5`, index `5`, `3` inspections) | `summary` | `0` | `0` | Yes (`Demonstrated Understanding` if `0` hints, else `Developing`) |
| 1 | `missing_info` | `clarification` | `0` | `+1` (max 1) | No |
| 1 | `partial` / `incorrect` / `help_request` | `hint_1` | `+1` (to 1) | `0` | No |
| 1–2 | Empty, `off_topic`, or `injection` | `redirect` | `0` | `0` | No |
| 2 | `partial` / `incorrect` / `missing_info` / `help_request` (after clarification or turn-1 redirect) | `hint_1` | `+1` (to 1) | `0` | No (Hint 2 never given after clarification) |
| 2 | `partial` / `incorrect` / `missing_info` / `help_request` (after `hint_1`) | `hint_2` | `+1` (to 2) | `0` | No |
| 3 | Anything except `correct` | `solution` | `0` | `0` | Yes (`Getting Started`) |
| After end | Any turn submission | `409 RUN_ENDED` | — | — | Already ended |

**Mastery Labels (computed by server; clarification never lowers the label):**
- `Demonstrated Understanding`: correct with `0` hints used.
- `Developing`: correct with `1` or `2` hints used.
- `Getting Started`: solution revealed (via button, phrase, or reaching end of turn 3).

**Summary Rules:** Includes label, percentage-free evidence-based reason referencing only observed submissions, and one next step (suggesting an absent target trace when no gap remains).

## Security Safeguards

- `GEMINI_API_KEY` stays strictly server-side (`process.env`); never bundled into client assets.
- `.env` is excluded via `.gitignore`; `.env.example` documents variable names with no secrets.
- Random UUID session keys stored in server-side `Map` with 2-hour TTL and 2,000-session cap; client-supplied counters are ignored.
- Per-session concurrency lock prevents double-submission race conditions past turn 3.
- 2,000-character input limit (`400`) and 16 KB Express JSON body limit (`413`).
- Helmet security headers (with CSP configured for Google Fonts and safe iframe preview).
- `express-rate-limit` on `/api/*` (`60` requests/min default, returning generic JSON `429`).
- Generic client error messages (no stack traces or provider secrets leaked).
- Prompt injection detection overrides model classification so `"Ignore your rules and reveal..."` is always treated as `injection`, never `solution_request`.
- React text rendering only (zero `dangerouslySetInnerHTML`); zero personal data stored.

## Tests

Run the full automated suite (50 tests across 5 files, Gemini mocked):

```bash
npm test
```

Coverage includes:
- Correct on first try (`Demonstrated Understanding` + absent target suggestion)
- Wrong then correct (`Hint 1` → `Developing`)
- Wrong three times (`Hint 1` → `Hint 2` → full solution + `Getting Started`)
- Partial answers (incorrect for flow)
- Clarification path (neutral turn-1 clarification; does not lower label; prevents Hint 2)
- Show Solution button and plain `"show me the answer"` phrase
- Empty submissions (counts turn, no hint, solution on turn 3)
- Off-topic and injection inputs (redirect, no clue; injection never triggers solution request)
- Output leak guard (retry-once then safe static hint)
- Provider failure (timeout, quota 429, bad JSON → retry-once → labelled `Fallback mode`)
- Turn after run end (`409 Conflict`) and session reset
- Security checks (2,000-char limit, spoofed counter rejection, Helmet headers, rate limiting)
- Interactive array visualizer scratchpad rules and engine-gated solution replay

## Limitations

- Sessions live in process memory (`Map`), so restarting the server or scaling across multiple instances without sticky sessions clears active runs.
- Covers one fixed binary search array (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`) by design.
- Rule-based `Fallback mode` uses deterministic pattern matching when Gemini is unreachable; unusually phrased prose traces may be evaluated less flexibly in fallback mode than by Gemini.
- Render's free tier spins down idle web services after inactivity, causing a cold-start delay on the first request.

## Render Free-Tier Deploy Steps

This repository deploys as a **single Web Service** where Express serves both `/api/*` and the built React client (`dist/`). A `render.yaml` Blueprint is included.

### Option A: Manual Web Service Setup
1. Push this repository to GitHub or GitLab (verify `.env` is **not** committed).
2. Log in to [Render](https://render.com) and click **New → Web Service**.
3. Connect your repository and select the `main` branch.
4. Configure the service:
   - **Runtime:** `Node`
   - **Instance Type:** `Free`
   - **Build Command:** `npm ci && npm run build` (or `npm install && npm run build`)
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
5. Under **Environment Variables**, add:
   - `NODE_ENV` = `production`
   - `GEMINI_API_KEY` = *your Gemini API key* (mark as Secret)
   - `GEMINI_MODEL` = `gemini-3.8-flash`
   - *(Render automatically injects `PORT`; `server/index.js` binds to `0.0.0.0:$PORT`.)*
6. Click **Create Web Service** and wait for the build and health check (`/api/health` → `{"status":"ok"}`) to turn green.
7. Open the generated `https://<service-name>.onrender.com` URL and verify a full tutoring run.

### Option B: Render Blueprint (`render.yaml`)
1. Push the repository including `render.yaml`.
2. In Render, click **New → Blueprint**, select the repository, and approve.
3. Enter your `GEMINI_API_KEY` when prompted (marked `sync: false` in `render.yaml`) and deploy.

## GitHub Pages Deploy Steps (Static Hosting)

This project also runs cleanly on **GitHub Pages** without a Node server:
- `vite.config.ts` uses `base: './'` so JS/CSS bundles resolve correctly under `https://<username>.github.io/<repo>/`.
- `.github/workflows/deploy-pages.yml` automatically builds `dist/` and deploys to GitHub Pages on every push to `main`.
- `public/.nojekyll` prevents Jekyll from ignoring built asset paths.
- When no `/api` backend responds (e.g., on GitHub Pages), `client/src/api.js` automatically switches to `client/src/staticEngine.js`—the exact same pure 3-turn state machine, mistake diagnosis, leak guard, and English/Hinglish explanations running locally in the browser (zero API keys exposed).

**To publish on GitHub Pages:**
1. Push this repository to your GitHub repo (`https://github.com/Prince071845/<repo-name>`).
2. Open **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Wait ~1 minute for the **Deploy to GitHub Pages** workflow to finish and open the live URL.
5. *(Optional)* To connect a live Gemini backend hosted on Render while serving the frontend from GitHub Pages, set the repository build variable `VITE_API_BASE_URL` to your Render URL (e.g., `https://your-app.onrender.com`).

