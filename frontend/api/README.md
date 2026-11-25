# `/api` — Vercel Serverless Functions

Files in this directory are deployed by Vercel as serverless functions (one file = one endpoint,
e.g. `contact.js` → `POST /api/contact`). They run **server-side only** and are never bundled into
the CRA client build — this is deliberately where secrets that must not reach the browser belong.

## `contact.js`

Receives two kinds of submission: the contact form (`{ name, email, message }`) and the free
site check offer (`{ kind: "audit", siteUrl, contact }`). After validation, each one is sent to
**every configured channel at once**:

| Channel | What happens | Variables |
|---|---|---|
| Sanity | a `contact` document is created (history/backup; see `backend/schemas/contact.js`) | `SANITY_WRITE_TOKEN` |
| Email | a notification is sent to `bohdan1trush@gmail.com` via [Resend](https://resend.com) | `RESEND_API_KEY` |
| Telegram | a bot sends the submission to your Telegram chat | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` |

A channel whose variables are missing is skipped. The visitor sees success when **at least one**
channel delivered, and an error only when none did — so a broken channel can't lose a message
silently. Failures are logged by channel name (Vercel → Project → Logs), never with the visitor's
details or any token.

### Required environment variables

Set these in **Vercel → Project Settings → Environment Variables** (Production and Preview) —
NOT in `frontend/.env`. Anything in `.env` prefixed `VITE_` is bundled into the public client JS.
After adding or changing a variable, **redeploy** — running functions only see variables that
existed when the deployment was built.

| Variable | Purpose | How to obtain |
|---|---|---|
| `SANITY_WRITE_TOKEN` | Creates `contact` documents in `l60w9avc` / `production` | [sanity.io/manage](https://sanity.io/manage) → project → API → Tokens → **Editor** role. Don't reuse the old token that was once in the frontend bundle; revoke it. |
| `RESEND_API_KEY` | Sends the email notification | Sign up at [resend.com](https://resend.com) **with `bohdan1trush@gmail.com`** and create an API key. The default sender `onboarding@resend.dev` only delivers to the address the Resend account was created with; to send from your own domain, verify it in Resend and change `NOTIFICATION_SENDER`. |
| `TELEGRAM_BOT_TOKEN` | The bot that messages you | In Telegram, open [@BotFather](https://t.me/BotFather) → `/newbot` → pick a name and username → copy the token it gives you. |
| `TELEGRAM_CHAT_ID` | Where the bot writes (your personal chat) | Open your new bot and press **Start** (a bot can't message you first). Then open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a browser and copy `result[0].message.chat.id` (a number). |

### Checking delivery after deploying

1. Submit the contact form on the live site with a test message.
2. You should get the Telegram message within seconds and the email within a minute (check Spam
   the first time and mark it "Not spam").
3. If the site shows an error, or a channel stays quiet, open Vercel → Project → Logs and look
   for `Contact channel "<name>" failed: ...` — the text after it says why (wrong token, chat
   not found, unverified sender, ...).

Locally, `npm start` (Vite) does not run these functions, so the form shows an error there. Use
`npx vercel dev` from `frontend/` to run the site and `/api` together with your Vercel variables.

### Notes

- If `bohdan1trush@gmail.com` ever changes, update `NOTIFICATION_RECIPIENT` in `contact.js` and the
  address in `Footer.jsx`.
- Telegram messages are sent as plain text (no Markdown/HTML parsing), so nothing a visitor types
  can break or inject formatting.
