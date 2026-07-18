# `/api` — Vercel Serverless Functions

Files in this directory are deployed by Vercel as serverless functions (one file = one endpoint,
e.g. `contact.js` → `POST /api/contact`). They run **server-side only** and are never bundled into
the CRA client build — this is deliberately where secrets that must not reach the browser belong.

## `contact.js`

Receives the portfolio contact form submission, validates it, writes a `contact` document to
Sanity (matching `backend/schemas/contact.js`), and sends an email notification via Resend so new
messages don't sit silently in the dataset.

### Required environment variables

Set these in **Vercel → Project Settings → Environment Variables** — NOT in `frontend/.env`.
`frontend/.env` is loaded by CRA's build step and anything in it prefixed `REACT_APP_` gets
bundled into the public client JS, which is exactly the exposure this endpoint exists to avoid.
Vars without that prefix (like the two below) aren't read by CRA at all — they only exist in the
serverless function's Node runtime, which is the correct place for them.

| Variable | Purpose | How to obtain |
|---|---|---|
| `SANITY_WRITE_TOKEN` | Auth token used server-side to create `contact` documents in the `l60w9avc` / `production` dataset | Generate a **new** token in [sanity.io/manage](https://sanity.io/manage) → this project → API → Tokens. Scope it to the narrowest role that can create documents (`Editor`, not `Administrator`) — it only ever needs to write `contact` documents. Do not reuse the old token that was previously embedded in the frontend bundle; treat that one as compromised and revoke it. |
| `RESEND_API_KEY` | Auth key for the [Resend](https://resend.com) HTTP API, used to email a notification on each new submission | Create a free Resend account, generate an API key from the dashboard. No SMTP setup or domain verification required to start — the function sends from Resend's shared `onboarding@resend.dev` sandbox sender by default. If `RESEND_API_KEY` is unset, the function logs a warning and skips the email step without failing the request (the Sanity write still succeeds). |

### Notes

- Notification emails are sent to the address already shown in the site's contact section
  (`bohdan1trush@gmail.com`, from `frontend/src/Container/Footer/Footer.jsx`). Update
  `NOTIFICATION_RECIPIENT` in `contact.js` if that address ever changes.
- Email delivery failure never fails the HTTP response — the contact document is already durably
  saved in Sanity by the time the email is attempted, so a Resend outage should not appear as an
  error to the site visitor.
- No PII (submitted name/email/message) is written to logs — only HTTP status codes and generic
  error messages.
