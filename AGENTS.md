# AGENTS.md — My Lawyer Super Admin Web Panel

Static vanilla HTML/CSS/ES-module Super Admin panel and password-reset page for **«Мій адвокат»**. No bundler, no framework, no build step — published directly from the repo root on Netlify (`netlify.toml`).

## Architecture & File Map

- `index.html` — Super Admin SPA shell (login view, stats grid, Workspaces tab, Users tab, modals, toast). All UI copy is in **Ukrainian (`lang="uk"`)**.
- `app.js` — Main client logic using `@supabase/supabase-js@2` loaded from `https://esm.sh/@supabase/supabase-js@2`.
- `config.js` — Public Supabase URL and publishable key (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`).
- `reset-password.html` & `reset-password.js` — Standalone public password-reset flow calling the `password-reset` Edge Function directly with `fetch` (no user session required).
- `styles.css` — Shared styling for both `index.html` and `reset-password.html`.
- `netlify.toml` — Static publish config (`publish = "."`) and security headers (`X-Frame-Options: DENY`, `no-referrer` + `no-store` on `/reset-password.html`).

## Backend & Supabase Context

This repo contains **frontend files only**. All Supabase Edge Functions, SQL migrations, and `config.toml` live in the companion mobile repository:

- **Backend root:** `d:\development\Mobile\my-lawyer\backend\supabase\`
  - Edge Functions: `functions/<slug>/index.ts` + `functions/_shared/`
  - Migrations: `migrations/0001_...sql` .. `0027_...sql`
- **Production Supabase project:** `advokatlink` (ref: `srwjjdbsmxumiugslekj`, URL: `https://srwjjdbsmxumiugslekj.supabase.co`).
- **Supabase CLI (run from `d:\development\Mobile\my-lawyer\backend`):**
  ```powershell
  npx supabase functions list
  npx supabase migration list --remote
  npx supabase db query --remote --read-only "<SQL>"
  npx supabase logs --remote --service postgres --level error --since 1h --output-format text
  npx supabase logs --remote --service function-edge --since 1h --output-format text
  npx supabase logs --remote --service functions --since 1h --output-format text
  npx supabase db push --remote --yes        # only after user approval
  npx supabase functions deploy <slug>       # deploy a specific Edge Function
  ```
  Note: Supabase CLI v3 uses `--remote` (not `--linked`) and requires `--read-only` for read queries or `--yes` for remote mutations.

### Edge Functions Used by This Panel

| Function | Caller | Purpose |
| --- | --- | --- |
| `admin-create-workspace` | `app.js` | Create workspace + invite initial lawyer(s) via OTP |
| `admin-manage-workspace` | `app.js` | `suspend`, `restore`, `delete` workspace (`admin_delete_workspace` RPC) |
| `admin-add-lawyer` | `app.js` | Add lawyer to workspace or resend OTP (`resend_only: true`) |
| `admin-manage-user` | `app.js` | `suspend`, `restore`, `delete` (`admin_delete_user` RPC + Auth delete), `reset_password`, `edit_user`, `change_email` |
| `password-reset` | `reset-password.js` | `verify` and `confirm` one-time password reset token (`verify_jwt = false`) |

## Coding & Security Rules

1. **Never put `service_role` or secret keys in this repo.** Only the public publishable key belongs in `config.js`. All privileged actions must remain server-side in Edge Functions verified via JWT + `profiles.is_super_admin`.
2. **Always extract Edge Function errors via `extractFunctionError(data, error)` in `app.js`.** In `@supabase/supabase-js@2`, non-2xx responses (400, 404, 409, 500) set `data = null` and `error.message = "Edge Function returned a non-2xx status code"`; the real `{ error: "..." }` payload must be read from `error.context.clone().json()`.
3. **Prevent XSS in template literals.** Always wrap user-controlled strings (`full_name`, `email`, `title`, etc.) in `escapeHtml(...)` before interpolating into `innerHTML`.
4. **Preserve password-reset token hygiene.** In `reset-password.js`, keep stripping `?token=` from `window.location` immediately via `history.replaceState`, clearing sensitive values from memory after submit, and keeping `Referrer-Policy: no-referrer` + `Cache-Control: no-store` in `netlify.toml`.
5. **Keep UI copy in Ukrainian** and consistent with existing labels, badges, modals, and toasts.
6. **Keep zero-build compatibility.** Do not introduce TypeScript, JSX, or npm build steps without explicit user approval; use standard browser ES modules.

## Verification Before Finishing

Run syntax checks on modified JS files (there is no bundler or test runner in this repo):

```powershell
node --check app.js
node --check reset-password.js
```
