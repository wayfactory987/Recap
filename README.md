# Recap

Progress cards for independent tutors and coaches. After each lesson the instructor writes three lines; the parent gets a clean, branded card by link.

**Stack:** React 18 + Vite + TypeScript, hosted on Vercel (free Hobby plan). Database, sign-in and row-level security on Supabase (free plan). Cost to launch: **€0/month**, plus a domain if you want one (about €10/year).

---

## 1. Run it locally

```bash
npm install
cp .env.example .env     # fill in the two values from step 2
npm run dev              # http://localhost:5173
npm test && npm run build
```

## 2. Create the database (Supabase, free)

1. Sign up at supabase.com, then **New project**. Pick the region closest to your users (Frankfurt works well for Bulgaria and the EU). Save the database password in a password manager.
2. **SQL Editor → New query**, paste all of `supabase/schema.sql`, click **Run**. This creates the tables, Row Level Security, limits and the parent-link functions. Then open a **new query**, paste all of `supabase/002_teacher_tools.sql` and **Run** it too (levels, goals, notes, parent numbers). Run each file once, in this order.
3. **Project Settings → API**: copy the **Project URL** and the **anon public** key into `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Do **not** copy the `service_role` key anywhere.
4. **Authentication → Providers → Email**: keep "Confirm email" **on** and set the minimum password length to **10**.
5. **Authentication → URL Configuration**: set **Site URL** to your production URL (step 3) and add these **Redirect URLs**: `https://YOUR-DOMAIN/app`, `https://YOUR-DOMAIN/reset`, `http://localhost:5173/app`, `http://localhost:5173/reset`.
6. **Authentication → Rate Limits**: leave the defaults on (they throttle sign-ins and emails). Recommended once you have real traffic: **Authentication → Attack Protection → enable CAPTCHA** (Cloudflare Turnstile is free). If you enable it, the sign-in form needs the Turnstile widget added.
7. **Authentication → SMTP**: the built-in email sender allows only a few emails per hour. Before real users arrive, connect a free custom SMTP provider (Resend, Brevo, or similar).

> Free-plan note: Supabase pauses free projects after 7 days without activity. Real usage keeps it awake. For a quiet launch, open the app weekly, or move to the Pro plan (about $25/month) once you have paying users.

## 3. Publish on Vercel

1. Push this folder to a new **private** GitHub repo:
   ```bash
   git init && git add . && git commit -m "Recap v1"
   git branch -M main
   git remote add origin git@github.com:YOU/recap.git
   git push -u origin main
   ```
2. At vercel.com: **Add New → Project → Import** the repo. Framework preset: **Vite** (auto-detected). Build command `npm run build`, output directory `dist`.
3. **Environment Variables**: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for Production and Preview, then **Deploy**.
4. Open the deployed URL, create an account, confirm the email, add a student and write a card. Open the card link in a private window to see what a parent sees.
5. Return to Supabase step 5 and put the real Vercel URL (or your custom domain) in Site URL and Redirect URLs.
6. **Custom domain (optional):** Vercel → Project → Settings → Domains → add it and follow the DNS instructions. HTTPS is automatic.
7. Check your headers at securityheaders.com. You should see an A or A+.

Every push to `main` deploys automatically, and pull requests get preview URLs.

## 4. Before you invite real users

- [ ] Replace the bracketed placeholders in `src/pages/PrivacyPage.tsx` (your name, address, email, hosting regions) and have it reviewed. The students are children, so take GDPR seriously. The app collects first names only by design.
- [ ] Add a short terms page if you charge money.
- [ ] Sign up two different accounts and confirm neither can see the other's students.
- [ ] Turn on 2FA for your GitHub, Vercel and Supabase accounts. Those three logins are the real keys to the system.
- [ ] The Supabase free plan has no point-in-time recovery, so export a backup before big changes.
- [ ] Enable GitHub's Dependabot alerts (config included) and run `npm run audit` now and then.

## 5. Security model (what's already done)

| Risk | Protection |
| --- | --- |
| One user reading another's data | Row Level Security on every table; policies check `owner_id = auth.uid()`. A composite foreign key stops a card pointing at someone else's student. |
| Users granting themselves a paid plan, or changing owners and tokens | Column-level grants: users can write only whitelisted columns. `plan` is writable only by the service role. |
| Free-plan bypass or abuse | The student limit (5 free, 300 max) and a 200-cards-per-day cap are enforced by database triggers, so the browser can't bypass them. |
| Guessing parent links | 128-bit random tokens. Links can be turned off or replaced instantly. The public functions return only first name, subject, instructor name and card text, never ids or emails. |
| Search engines or referrers leaking links | `noindex` meta plus `X-Robots-Tag`, `no-store` caching and `Referrer-Policy: no-referrer` on `/c/*` and `/p/*`. |
| XSS | React escapes all text, there is no `dangerouslySetInnerHTML`, and a strict CSP applies (`script-src 'self'`, no inline scripts or styles, no third-party hosts). Fonts are self-hosted. |
| Clickjacking, MIME sniffing, downgrade | `frame-ancestors 'none'`, `X-Frame-Options`, `nosniff`, HSTS (2 years, preload). |
| Account enumeration | Sign-up and password reset show the same message whether or not the email exists. |
| Weak passwords and brute force | 10+ character minimum (client and Supabase), Supabase's built-in rate limits, optional CAPTCHA. |
| Parents' phone numbers | Stored in their own table with Row Level Security, only the owning teacher can read them, validated as real phone numbers, never returned by the public link functions, included in data export and wiped on account deletion. |
| Teacher-only notes (level, goal, notes, private notes) | Same owner-only rules. The public functions select only the card text, so these can never reach a parent link. |
| Leaked secrets | Only the public anon key is in the browser. `.env` is git-ignored. No service key anywhere. |
| Privacy rights | Settings offers a full data export and permanent account deletion (cascades to all data). |
| Supply chain | Lockfile, Dependabot, and CI that runs tests, build and `npm audit`. |

### Known limits

- **Billing is not built.** The `plan` column and the free-plan limit work, but there is no Stripe checkout yet. To charge, add Stripe Payment Links plus a small Vercel serverless function that verifies Stripe's webhook signature and sets `profiles.plan = 'pro'` using the service role key. That key must live only in Vercel's server-side env vars, never in a `VITE_` variable.
- The parent-link functions can be called directly from the internet, so their protection is token entropy rather than rate limiting. If you ever see abuse, move them behind a Vercel function with rate limiting.
- The session is stored in the browser (Supabase's default). The strict CSP is what protects it from script injection, so don't loosen the CSP casually.
- I tested the build, type checks, unit tests and the rendered pages (with mocked responses). I could not run it against a live Supabase project from here, so do the two-account check in step 4 after setup.
