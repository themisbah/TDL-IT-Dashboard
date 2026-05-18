# TDL Helpdesk Dashboard — Import Guide

Drop these files into the `TopDog-Law/tdl-reporting` repo at the paths shown below.
The folder structure in this zip mirrors the repo exactly.

---

## Files & destinations

| File in this zip | Destination in repo |
|---|---|
| `app/(dashboard)/helpdesk/page.tsx` | `app/(dashboard)/helpdesk/page.tsx` ← new file |
| `components/helpdesk/HelpdeskCharts.tsx` | `components/helpdesk/HelpdeskCharts.tsx` ← new file |
| `app/(dashboard)/layout.tsx` | `app/(dashboard)/layout.tsx` ← replaces existing (adds "IT Helpdesk" nav entry) |

---

## Steps

1. **Clone or pull** the repo so you are on a fresh `main`.
2. **Copy files** — drag the folders from this zip into the repo root, or run from the repo root:
   ```
   cp -r path/to/zip/app .
   cp -r path/to/zip/components .
   ```
3. **Set Vercel environment variables** (Settings → Environment Variables → Production):

   | Variable | Value |
   |---|---|
   | `JIRA_DOMAIN` | `topdoglaw.atlassian.net` |
   | `JIRA_PROJECT` | your project key e.g. `IT-OPS` |
   | `JIRA_API_TOKEN` | Base64-encoded `email:token` |

4. **Type-check locally** before pushing:
   ```bash
   pnpm tsc --noEmit
   ```
   Fix any errors reported, then:
   ```bash
   git add .
   git commit -m "feat: add IT Helpdesk dashboard"
   git push origin main
   ```
5. Vercel auto-deploys on push to `main`. Dashboard will be live at:
   **https://tdl-reporting.vercel.app/helpdesk**

---

## Notes

- `layout.tsx` adds `{ href: "/helpdesk", label: "IT Helpdesk" }` to `NAV_ITEMS`. All other nav entries are preserved unchanged.
- Jira data is fetched server-side — the API token is never exposed to the browser.
- Onboarding counts are entered manually in the UI and persist for the browser session. For cross-session persistence, connect to BigQuery or Vercel KV storage.
