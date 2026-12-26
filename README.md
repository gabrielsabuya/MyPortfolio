# Editorial Portfolio Studio

An interactive **Editorial Studio** personal portfolio built with **Next.js 16 (App Router)**, **React 19**, and **Tailwind CSS v4**, structured for **Vercel Cloud Deployment** with automatic **zero-setup local dev storage fallbacks**.

## Highlights

- **Editorial Studio Aesthetic**: Warm alabaster & archival ink light mode with an instant dark mode toggle (`Fraunces` editorial serif + `Plus Jakarta Sans` + `JetBrains Mono`).
- **Interactive Portfolio Showcase (`/`)**:
  - Searchable & filterable **Projects Archive** with full case-study modal and multi-image gallery preview.
  - **Certificates, Awards & Credentials Vault** supporting uploaded images and embedded PDF viewing, plus one-click Credential ID copy and verification links.
  - **Skills Matrix & Experience Timeline** plus downloadable **Resume PDF**.
- **Hybrid System Wishboard (`#wishboard`)**:
  - Visitors can pitch **Web Apps**, **Mobile Apps (iOS/Android)**, **Web + Mobile Suites**, **AI Tools**, or **Extensions/CLIs** they want you to build.
  - **Hybrid Privacy**: Submit **publicly** on the community board (with deduplicated visitor upvoting and live `Submitted → Reviewing → In Progress → Built` status tracking) OR **privately** straight to your owner inbox.
  - Submitter contact emails are strictly stripped from public APIs and visible only inside your Admin Studio.
- **Passcode-Protected Admin Studio (`/admin`)**:
  - Drag-and-drop file uploads with server-side **magic-byte verification** (PNG, JPG, WebP, GIF, PDF — SVG/HTML blocked to prevent stored XSS).
  - Full CRUD for Projects, Certificates, Profile/Skills/Experience/Resume, and Wishboard Triage (status updates, public Creator Studio Notes, linking built projects).

## Quick Start (Local Development)

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to explore the portfolio and [http://localhost:3000/admin](http://localhost:3000/admin) to open the Admin Studio.

- **Default Local Dev Admin Login**: `gabrielsabuyabusiness@gmail.com` / `studio-2026` (active only when `NODE_ENV !== "production"` and `ADMIN_PASSCODE` is unset).
- **Local Dev Storage**: Automatically persisted to `.data/portfolio.json` and `.data/uploads/` (gitignored) so you can upload projects, certificates, and wishes immediately with zero external accounts.

To use your own passcode locally, copy `.env.example` to `.env.local` and set `ADMIN_EMAIL`, `ADMIN_PASSCODE`, and `SESSION_SECRET`.

## Deploying to Vercel (Cloud Storage)

This codebase automatically upgrades from local dev storage to Vercel cloud storage as soon as environment variables are connected:

1. **Neon Postgres** (replaces `.data/portfolio.json`; tables auto-initialize on first request):
   ```bash
   vercel install neon
   ```
2. **Vercel Blob** (replaces `.data/uploads/`):
   ```bash
   vercel storage create portfolio-media --type blob
   ```
3. **Upstash Redis** (distributed rate limiting for Admin Login, Wish Submissions & Upvotes):
   ```bash
   vercel install upstash
   ```
4. **Required Production Security Env Vars** (set in Vercel Project Settings → Environment Variables):
   - `ADMIN_EMAIL` (your admin sign-in email, e.g. `gabrielsabuyabusiness@gmail.com`)
   - `ADMIN_PASSCODE` (or `ADMIN_PASSCODE_HASH` formatted as `scrypt$<saltHex>$<hashHex>`)
   - `SESSION_SECRET` (32+ char random secret, e.g. `openssl rand -hex 32`)
