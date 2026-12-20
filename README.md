# Syana Plus (صيانة بلس)

A mobile-first web app for a phone-repair shop. Customers follow their device and queue position without calling the shop; the owner runs intake, repairs, parts, customers and — most importantly — **the money**: what each repair earns, how the profit is split between the technician and the shop, and whether the business is winning or losing.

* **Language / direction:** Arabic (Egyptian dialect), RTL. All user-facing copy is Arabic; code, comments and this document are English.
* **Stack:** Next.js 15 (App Router) · React 19 · TypeScript · Supabase (Postgres + Auth + RLS) · Three.js · hand-written CSS · installable PWA.
* **Hosting model:** a static-ish Next.js front end talking **directly to Supabase from the browser**. Security lives in the database (Row Level Security + `security definer` functions), not in Next.js routes.

---

## Table of contents

1. [What the product does](#1-what-the-product-does)
2. [Quick start](#2-quick-start)
3. [Environment variables](#3-environment-variables)
4. [Database setup and migrations](#4-database-setup-and-migrations)
5. [Roles and access control](#5-roles-and-access-control)
6. [The money model](#6-the-money-model-read-this-first)
7. [Repair lifecycle](#7-repair-lifecycle)
8. [Architecture and folder map](#8-architecture-and-folder-map)
9. [Routes](#9-routes)
10. [Database reference](#10-database-reference)
11. [Customer-facing site](#11-customer-facing-site)
12. [Admin UI conventions](#12-admin-ui-conventions)
13. [PWA, offline and push notifications](#13-pwa-offline-and-push-notifications)
14. [Photos (before / after)](#14-photos-before--after)
15. [Sound and voice](#15-sound-and-voice)
16. [Build, deploy, operate](#16-build-deploy-operate)
17. [Security notes](#17-security-notes)
18. [Known limitations and roadmap](#18-known-limitations-and-roadmap)
19. [Conventions for contributors](#19-conventions-for-contributors)
20. [Retention layer: warranty, passport, updates, reminders, estimator, referrals](#20-retention-layer)

---

## 1. What the product does

**For customers (public, no login)**

* Track a device with the receipt number or a private link/QR (`/track`), see its timeline, approve or reject the quoted price.
* See the live queue (no names, phones, IMEI) and their own turn.
* Browse before/after photos of real jobs, with an optional voice comment.
* Learn about common faults through an interactive 3D phone and explainer pages.
* Contact the shop on WhatsApp with ready-made messages.

**For the shop (login required)**

* Intake of a device in seconds (returning customers are auto-filled by phone number).
* Guided repair flow: diagnose → quote → customer approval → repair → test → ready → deliver.
* Parts inventory with weighted-average cost, plus per-ticket direct costs.
* Payments, invoices, per-ticket profit split, owner settlements.
* Dashboard and reports: revenue, cost, profit, "my share", the shop's share, money owed by customers, money owed to the technician, losses.
* Push notifications when a customer answers a quote, even with the app closed.

---

## 2. Quick start

Requirements: **Node.js 18.18+** (20 or 22 recommended), a Supabase project.

```bash
npm install
cp .env.example .env.local        # fill in the values, see section 3
# run the SQL files in supabase/migrations/ in order (section 4)
npm run dev                       # http://localhost:3000
```

Create the first admin (section 5), then sign in at `/login`.

Scripts:

| Script | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build; `postbuild` then runs `scripts/precache.mjs` |
| `npm start` | Serve the production build |
| `npx tsc --noEmit` | Type-check (strict mode is **off** in `tsconfig.json`) |

---

## 3. Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Supabase anon (public) key. Safe in the browser **only because RLS is on** |
| `NEXT_PUBLIC_SHOP_WHATSAPP` | optional | Fallback WhatsApp number used by one easter-egg component (`Fun.tsx`). The real contact number lives in the `shop_settings` table |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD` | optional | Enables the camera/upload button for before/after photos |
| `NEXT_PUBLIC_CLOUDINARY_PRESET` | optional | **Unsigned** Cloudinary upload preset |
| `NEXT_PUBLIC_VAPID_KEY` | for push | Web Push public key (`npx web-push generate-vapid-keys`) |
| `VAPID_PRIVATE_KEY` | for push | Web Push private key — server only |
| `PUSH_SECRET` | for push | Shared secret between the database and `/api/push` — server only |

Rules:

* Anything prefixed `NEXT_PUBLIC_` is shipped to every visitor. Never put a secret there.
* **Never commit `.env.local`** (it is in `.gitignore`). If an archive containing it has ever been shared, rotate the VAPID keys and `PUSH_SECRET` and consider rotating the Supabase keys.
* The service-role key is never used by this app and must never be added to it.

---

## 4. Database setup and migrations

Run every file in `supabase/migrations/` **in numeric order** in the Supabase SQL editor (or via the Supabase CLI).

| File | Purpose |
| --- | --- |
| `001_core.sql` | Enums, tables, triggers, business functions, RLS and grants |
| `002_public_queue.sql` | `public_work` column and the public `public_queue()` function |
| `003_shop_settings.sql` | Single-row `shop_settings` (contact name, WhatsApp) |
| `004_profit_split_admin.sql` | `set_profit_split()` — owner changes the shop's percentage |
| `005_short_numbers.sql` | Short receipt number `no` (reused once a device leaves the shop); updates `public_queue()` and `track_repair()` |
| `006_before_after.sql` | Photo-link columns and `public_gallery()` |
| `007_push.sql` | `push_subs`, `push_config`, trigger that calls `/api/push` through `pg_net` |
| `008_gallery_details.sql` | `gallery_details` free text, updates `public_gallery()` |
| `009_ticket_costs.sql` | Direct costs on a ticket: `add_ticket_cost()` / `remove_ticket_cost()` (see section 6) |
| `010_diagnosis.sql` | `repair_tickets.fault` (diagnosis slug), and `public_queue()` / `track_repair()` now return it (see section 11) |
| `011_warranty.sql` | Warranty: settings, per-fault defaults, start-at-delivery trigger, claims, zero-price follow-up ticket, `track_warranty()` / `claim_warranty()` (section 20) |
| `012_device_passport.sql` | Needs 011. `devices`, automatic ticket→device linking (+ back-fill), part quality, `public_passport()` / `track_passport()` / `set_passport_public()` |
| `013_progress_updates.sql` | `ticket_updates` (note + up to 3 photos), `track_updates()` |
| `014_reminders.sql` | Needs 011. `reminder_rules`, `reminders`, delivery trigger, `mark_reminder()` |
| `015_price_estimator.sql` | Needs 011. `price_table`, anonymous `estimate_stats`, `price_estimate()` / `price_models()` |
| `016_referral_loyalty.sql` | Needs 011. Referral codes, `reward_ledger`, delivery reward trigger, `link_referral()`, `redeem_reward()`, `track_reward()`; narrows `customers` grants |

Post-migration, one-time steps:

```sql
-- 1) Push: tell the database where to call (use your real domain and the same PUSH_SECRET as the app)
insert into push_config (url, secret) values ('https://YOUR-DOMAIN/api/push', 'THE-PUSH-SECRET');

-- 2) Admin user: first create the user in Supabase > Authentication, then:
insert into profiles (id, full_name, role) values ('<auth.users id>', 'Name', 'owner');
```

Migrations 001–010 are **not idempotent** (several use plain `create function`); 011–016 are written to be re-runnable (`if not exists`, `create or replace`, `drop … if exists`). Run each once; for changes, add a new numbered file rather than editing an old one.

---

## 5. Roles and access control

Roles (`app_role` enum): `owner`, `receptionist`, `technician`, `accountant`, `inventory`.

* `has_role(...)` returns true when the signed-in, **active** profile is an `owner` *or* has one of the listed roles. **`owner` implicitly holds every role.**
* There is no sign-up screen. Staff accounts are created in Supabase Auth and given a row in `profiles`.
* Staff reads (`customers`, `repair_tickets`, `quotations`, `parts`, …) need any active profile.
* **Financial tables** (`invoices`, `payments`, `stock_movements`, `ticket_costs`, `settlements`, `profit_sharing_rules`) are readable only by `accountant` (and therefore `owner`).
* Writes go through `security definer` functions that call `require_role(...)`, or through narrow column-level grants.
* The anonymous (public) role can only execute: `track_repair`, `decide_quote`, `public_queue`, `public_gallery`, and read `shop_settings`.

In practice the app is built for a single owner-operator (the dashboard assumes the signed-in user is the technician who owns the "my share" column). Other roles exist in the schema and work, but the UI is not tailored per role.

---

## 6. The money model (read this first)

Everything in the admin follows one rule. **The price quoted to the customer is made of three things:**

```
price to customer  =  part cost  +  my share  +  the shop's share

profit             =  price − direct costs          (parts + any other direct cost)
my share           =  profit × technician_pct / 100
shop's share       =  profit − my share
```

Example: screen replacement quoted at **800**, the part costs **450**, split 50/50.
Profit = 350 → my share **175**, shop's share **175**. (It is *not* 400/400.)

Where each number comes from:

* **Price** — the latest *approved* row in `quotations` for the ticket.
* **Direct costs** — the sum of
  * `stock_movements` for the ticket (`-qty × unit_cost`; consumption is negative qty, returns are positive), and
  * `ticket_costs` (positive = a cost, negative = a reversal).
* **Split percentage** — `repair_tickets.technician_pct`, a **snapshot** taken from the newest `profit_sharing_rules` row when the ticket is created. Changing the percentage later does not touch old tickets; `set_profit_split(pct, apply_open)` can optionally re-snapshot open, not-yet-invoiced tickets.
* **Invoice** — `finalize_invoice(ticket)` freezes revenue, direct cost, profit and both shares into `invoices` (a row per ticket, immutable afterwards). The DB enforces `profit = revenue − direct_cost` and `technician_share + shop_share = profit`.

The same arithmetic is mirrored in `lib/money.ts` (`split`, `costLines`) so the UI can preview results before an invoice exists. **If you change the rule, change both the SQL function and `lib/money.ts`.**

### Recording a part cost (two ways)

1. **From stock** — buy the part into inventory (`Parts` page, "شراء"), then "صرف قطعة غيار" on the ticket. Uses weighted-average cost.
2. **Directly on the ticket** — type the part cost while quoting, or use *Device accounts → Add cost* (`add_ticket_cost`). Use this for parts you buy ad hoc for one customer. Removing a line writes a negative reversal row (`remove_ticket_cost`), so the history stays auditable.

Do not record the same part both ways; the ticket's cost list shows every line and its source (stock / direct cost) so duplicates are visible and removable.

### Losses

* A ticket whose costs exceed its price produces a **negative profit**. Today the loss is split with the same percentage (so "my share" goes negative too). It is flagged in red on the ticket and listed under "فين بخسر؟" on the dashboard.
* Parts consumed on tickets that were **cancelled** never reach an invoice. The dashboard shows them separately as sunk cost; they are *not* subtracted from profit.

### Cash vs. profit

* `payments` track money actually collected (cash only in the UI; the table also allows card/wallet/transfer). Refunds are negative amounts and cannot exceed what was paid; overpayment is rejected.
* `settlements` record money the shop actually handed to the technician. Dashboard "owed to me" = Σ `technician_share` of all invoices − Σ `settlements`.
* Customer debt = Σ invoice revenue − Σ payments on invoiced tickets.

### Dashboard definitions (`app/admin/page.tsx`)

| Figure | Definition |
| --- | --- |
| Net share (hero card) | Σ `technician_share` of invoices finalized in the selected period |
| Revenue / Cost / Profit | Σ `revenue` / `direct_cost` / `profit` of those invoices |
| Shop share | Σ `shop_share` |
| Owed to me | all-time Σ `technician_share` − Σ `settlements` |
| Customer debts | all-time, see above |
| Expected from open devices | for open tickets with an approved quote: `split(quote, costs so far, pct).mine` |
| Where am I losing | invoices with `profit < 0`; plus cost sunk in cancelled tickets |

Periods use **Cairo days** (`Africa/Cairo`) via `cairoDay()`.

---

## 7. Repair lifecycle

Statuses (`repair_status`): `received → diagnosing → awaiting_approval → queued ⇄ awaiting_parts → in_progress ⇄ testing → ready → delivered`, plus `cancelled` (allowed only before work starts).

Allowed moves are data, in `status_transitions`, enforced by `change_status()`. Extra guards:

* Moving to `queued` / `in_progress` requires the latest quotation to be `approved` (`quotation_not_approved`).
* Moving to `delivered` requires an invoice (`invoice_required`).
* `finalize_invoice` requires status `ready`.
* Parts and costs cannot be added once an invoice exists (`ticket_invoiced`).

The ticket page (`app/tickets/[id]/page.tsx`) shows **one "next step" card** per status (label in `lib/stages.ts → NEXT`). Typical happy path: *Receive → write price and part cost → send price on WhatsApp → customer approves (or staff approves on their behalf) → Start repair → Device ready → Deliver and collect cash* (this finalizes the invoice, records the payment and delivers in one tap). "History and manual status change" is the escape hatch for any legal transition.

Every status change is appended to `status_history`; the customer timeline and the gallery "delivered on" date are derived from it.

Short receipt numbers (`repair_tickets.no`) are the smallest integer not used by a device still in the shop; the long `ref` (`SP-000123`) stays internal and is part of the customer tracking link together with a secret `tracking_token`.

---

## 8. Architecture and folder map

```
app/                    Next.js App Router pages (almost all are client components)
  admin/                Dashboard (money + open devices)
  tickets/              List, intake (/new) and the ticket page (/[id])
  parts/ customers/     Inventory and customers
  reports/              Date-range report, CSV export, settlements
  settings/             Profit split (owner) and contact details
  gallery/              Admin editor entry for before/after jobs
  queue/ track/ …       Public customer pages
  fault/[slug]/         Fault explainer pages
  api/push/route.ts     The only server route: sends Web Push (called by Postgres)
  globals.css           Base design system
  premium.css           Later overrides and newer components (loaded after globals.css)
  refine.css            Final refinement layer (loaded last): accessible focus rings, contrast-safe text colour, stacked toasts, empty states, desktop navigation
  manifest.ts           PWA manifest
components/
  Shell.tsx             Auth gate, admin top bar/tabs, "more" sheet, page transitions
  Finance.tsx           Device accounts panel, quote form, profit breakdown
  Decisions.tsx         Polls for customer quote answers; toasts + push registration
  Gallery.tsx           Public before/after gallery + full-screen viewer
  BeforeAfterEditor.tsx Admin photo links, work list, publish switch
  PhoneLab.tsx, phone3d/ Interactive 3D phone (Three.js, lazy-loaded)
  charts.tsx            Dependency-free RTL SVG charts
  ui.tsx                Loader, Logo, Steps, PageHero, …
lib/
  db.ts                 Supabase client, helpers (run, useData, all, money, cairoDay, …)
  money.ts              Profit-split arithmetic mirrored from SQL
  analytics.ts          Range / bucketing helpers shared by dashboard and reports
  stages.ts             Status groups, colours and "next step" labels
  msgs.ts               Every WhatsApp message template
  voice.ts, fx.ts       Voice lines with synced captions; UI sounds, toasts, notifications
  push.ts, cloud.ts     Push subscription; Cloudinary helpers
supabase/migrations/    Ordered SQL (section 4)
public/                 Icons, fonts (self-hosted woff2), sfx/ audio, reel/ images, sw.js
scripts/precache.mjs    Generates public/precache.json after build
```

Key design decisions:

* **No ORM, no API layer.** The browser calls Supabase directly. Reads use `from(...).select(...)`; every state-changing business action is an `rpc()` to a Postgres function, so rules (transitions, overpayment, quote approval, invoicing) cannot be bypassed from the client.
* **`run()` wrapper** (`lib/db.ts`) turns database error codes into friendly Arabic messages (`ERR` map) and shows a toast. Add new error codes there.
* **Idempotency keys** (`crypto.randomUUID()` kept in a `useRef` until success) on payments, stock moves, settlements and costs make double taps and retries safe.
* **Paging:** `all(table, select)` pages through 1000-row chunks. The dashboard loads whole tables client-side; fine for a single shop, revisit if tickets reach many tens of thousands.
* **Styling:** plain CSS, no framework. `premium.css` loads last and intentionally overrides `globals.css`. Admin rules are scoped under `.appshell`. Mixed-direction text is wrapped in `<bdi>` or `iso()` so numbers and Latin device names do not reorder Arabic sentences.

---

## 9. Routes

| Route | Audience | Notes |
| --- | --- | --- |
| `/` | public | The whole customer site: tabs for home, queue, before/after, video and contact |
| `/track` | public | Customer tracking (needs reference + token) |
| `/fault/[slug]` | public | Fault explainer pages |
| `/queue`, `/works`, `/contact`, `/services` | see note | Standalone versions of the customer tabs |
| `/login` | public | Email + password (Supabase Auth) |
| `/admin` | staff | Dashboard |
| `/tickets`, `/tickets/new`, `/tickets/[id]` | staff | Devices |
| `/passport?t=<token>` | public | Device passport (read-only, no personal data); `&buyer=1` opens the buyer view |
| `/estimate` | public | Honest price ranges, from the `price_table` you maintain |
| `/reminders`, `/prices` | staff | Today's reminders; price table + what people ask about (under "More") |
| `/gallery` | staff | Admin list of before/after jobs (edit, publish, hide) |
| `/parts`, `/customers`, `/reports`, `/settings` | staff | Under the "More" sheet |
| `POST /api/push` | database only | Requires header `x-push-secret` |

Open (no-auth) paths are decided in `Shell.tsx`: `/`, `/login`, `/track`, `/passport`, `/estimate`, and anything under `/fault`. **Note:** the standalone `/queue`, `/works`, `/contact` and `/services` routes are *not* in that list, so they currently sit behind the login redirect; customers reach the same content through the tabs on `/`. Add them to the `open` list in `Shell.tsx` if they should be public links. Other pages require a Supabase session and redirect to `/login` otherwise. **This redirect is a convenience, not security** — see section 17.

---

## 10. Database reference

Core tables (money is `numeric(12,2)`, EGP; timestamps are `timestamptz`):

| Table | Notes |
| --- | --- |
| `profiles` | Staff, role, `active` flag |
| `customers` | Unique phone (`^\+?[0-9]{8,15}$`) |
| `repair_tickets` | Device, complaint, status, `technician_pct` snapshot, `tracking_token`, `no` short number, `public_work`, photo links, `show_in_gallery`, `gallery_details` |
| `status_history` | Append-only audit of transitions |
| `quotations` | Versioned per ticket; `pending → approved / rejected` |
| `parts`, `stock_movements` | Inventory with weighted average cost; kinds `purchase / consume / return / damage / loss` |
| `ticket_costs` | Direct costs per ticket; negative rows reverse (`reverses` links to the original) |
| `invoices` | One per ticket; frozen revenue, cost, profit and shares |
| `payments` | Signed amounts, idempotent |
| `settlements` | Money handed to the technician |
| `profit_sharing_rules` | History of the percentage; newest row is current |
| `shop_settings` | Single row: contact name and WhatsApp |
| `push_subs`, `push_config` | Push endpoints; config has **no RLS policies on purpose** |

Functions (all `security definer`, `search_path = public`):

| Function | Who | Purpose |
| --- | --- | --- |
| `change_status` | receptionist, technician | Validated status transition |
| `decide_quote` | staff, or anon with the ticket token | Approve / reject the open quote |
| `move_stock` | inventory, technician | Purchase / consume / return / damage / loss |
| `add_ticket_cost`, `remove_ticket_cost` | accountant, receptionist, technician | Direct costs and reversals |
| `finalize_invoice` | accountant, receptionist | Freeze the money for a `ready` ticket |
| `record_payment` | accountant, receptionist | Idempotent payment / refund |
| `set_profit_split` | owner | Change the shop's percentage |
| `track_repair`, `public_queue`, `public_gallery` | anon | Privacy-filtered public views |

Public functions deliberately omit names, phones, IMEI and prices where inappropriate (the gallery exposes no price at all; the queue exposes only the latest quoted amount).

---

## 11. Customer-facing site

* **Home** — hero, six common faults, the 3D phone lab, queue summary, the customer's own device card (receipt number is remembered in `localStorage`).
* **Queue** — refreshes every 20 s while visible and on tab focus (`useQueue`). Alerts the customer (vibration, beep, title flash, system notification if allowed) when their own status changes.
* **Tracking** (`/track?ref=…&token=…`) — needs **both** the reference and the secret token from the customer's link/QR; lets the customer approve or reject the price.
* **Before / after** — draggable reveal slider (only the round handle moves it, so scrolling past never disturbs it). When a card scrolls into view the beam sweeps across and back twice, then rests in the middle (`REST`, `LEG` in `Gallery.tsx`; skipped with reduced motion). Photos are requested only for cards near the viewport, at 480–960 px (`cldSet`), 8 cards per page; the last gallery is cached in `localStorage` so the tab opens instantly, full-screen detail viewer, optional voice comment with live captions.
* **Video** (`Reel.tsx`) — a single audio file drives a captioned two-character scene.
* **Faults** — `lib/faults.ts` holds the copy, `components/phone/*` the illustrations.
* **Desktop gate** — `PhoneOnly.tsx` shows a "made for mobile" notice when the physical screen is ≥ 600 px, on the customer pages only (`/`, `/track`, `/fault/*`). The login and every admin screen are never gated: tablets get the phone layout in columns, laptops and desktops get the top navigation bar and the two-column dashboard (`refine.css`, last section).

---

### Diagnosis: "see the fault yourself"

After diagnosing, the technician picks the fault in the ticket page (`components/FaultPicker.tsx`, saved in `repair_tickets.fault`). Before that the device just shows its status. Once a fault is set (and the device is still in the shop) the home tab shows a calm card above the 3D mat, "جهازك X / العطل: Y" (`components/SeeFault.tsx`), and the phone on the mat gets a thin red outline around the faulty part (red is only ever that outline and small tags, never a fill). Tapping the card or the phone opens the 3D widget on that part with the explanation (`components/FaultBody.tsx`). `/track` shows the same card under the status. Without WebGL the card opens the text in a sheet. The customer finds their device by typing the receipt number in the tracking card (a hint under the field says so).

* All faults live in `lib/diagnosis.ts`: `slug`, admin `label`, `group` (`hw` or `sw`), `part` (the id of the part in `components/phone3d/model.ts` that turns red) and the customer text. Software faults have no part of their own, so they point at the board.
* To add a fault, add it to `DIAGS` **and** to the `fault_known` check constraint in a new migration. Never rename a slug that is already in use.
* `PhoneScene.setAlert(partId)` draws the red outline. `PhoneLab` and `Widget` take an optional `fault` prop.

## 12. Admin UI conventions

* **One obvious next action** per ticket status (the "الخطوة الجاية" card).
* **Device accounts** panel (`components/Finance.tsx`) sits first in the ticket sidebar: breakdown, every cost line with its source, add/remove cost, collected vs. remaining.
* **Quote form** shows profit and both shares live while typing the price and the part cost.
* **Button rows** (`.btns`, `.tk-tools`, `.quick-chips`) are always **one line**; if they overflow, only that row scrolls horizontally (`premium.css`, last section). Do not let button groups wrap or make the page scroll sideways.
* **Intake** has quick-pick chips for brands and common complaints (`QUICK` in `app/tickets/new/page.tsx`). Complaint chips *append* (comma-separated) so several symptoms can be tapped quickly; brand chips replace the field.
* Money is formatted with `money()` (`1,234.50 ج.م`). Dates with `when()` in Cairo time.
* Toasts: `run()` shows success/failure for every rpc; add friendly messages for new error codes in `ERR`.

---

## 13. PWA, offline and push notifications

* **Manifest:** `app/manifest.ts` (standalone, RTL, maskable icon).
* **Service worker:** `public/sw.js`, registered in production only, after the page has loaded. At install it caches only `/` and `/offline.html`; once the page is idle it sends a `warm` message and the worker fetches `public/precache.json` (written by `scripts/precache.mjs` after every build) to cache the remaining pages, `public/` files and `.next/static` assets. Audio under `/sfx/` is warmed only on a 4g connection; nothing is warmed when Data Saver or 2g is on. Navigations are network-first with cache fallback and `/offline.html` as the last resort. Supabase RPC calls (POST) are never cached. Audio is served from cache with HTTP range support.
* **Cache versioning:** bump the `C = 'syana-v5'` constant in `sw.js` when you need to force-refresh clients.
* **Admin push:** when a customer answers a quote, a trigger on `quotations` (`push_on_decision`) calls `POST /api/push` through `pg_net` with the registered subscriptions; the route signs and sends with `web-push`. Failure to notify never blocks the customer's answer (the trigger swallows errors). While the app is open, `Decisions.tsx` also polls every 10 s and shows persistent cards.
* If you add public pages, add them to the `pages` list in `scripts/precache.mjs`.

---

## 14. Photos (before / after)

Photos are **never stored in the database or in Supabase Storage** — only `https://` links (constraint `photo_links_https`). Two ways to add them in the ticket page:

* Paste links, or
* Enable Cloudinary (`NEXT_PUBLIC_CLOUDINARY_*`): the camera button shrinks the image to 1600 px in the browser and uploads it with an **unsigned** preset to the `syana-plus` folder. `cld()` requests lighter copies (`f_auto,q_auto,w_…`) for display.

A job appears publicly only when both photos exist, `show_in_gallery` is true and the status is `ready` or `delivered` (max 30 newest).

---

## 15. Sound and voice

* **UI sounds** (`lib/fx.ts`): tiny WebAudio tones for taps/success/error; muted via the speaker button in the admin bar (`localStorage.mute`).
* **Voice lines** (`lib/voice.ts`): audio files in `public/sfx/` with word-level timing tables so captions type out in sync with the voice. The public choice is stored under `localStorage.snd` (`on | off`). Browsers only allow sound after a tap, so `unlock()` is called from the toggle.
* The before/after tab's sound button (`SoundBtn.tsx`) is full width and centred above the cards, with an animated level icon when on.

---

## 16. Build, deploy, operate

* Any Node host that can run `next build && next start` works (Vercel is the simplest). Set the environment variables from section 3; `NEXT_PUBLIC_*` values are inlined **at build time**, so rebuild after changing them.
* `postbuild` must run (it creates `public/precache.json`); do not skip it or offline mode will degrade.
* Supabase: enable the `pg_net` extension for push; add your site URL to Auth redirect settings if you add OAuth later.
* **Backups:** use Supabase's daily backups (or `pg_dump`). `invoices`, `payments` and `settlements` are the financial record.
* **Changing the split:** *Settings → shop percentage*. Old invoices never change.
* **Fixing a wrong invoice:** invoices are immutable by design. Record the correction as a refund/payment and document it, or fix directly in SQL as an owner-level operation.

---

## 17. Security notes

* The front end is public; **all protection is Row Level Security and function checks**. Treat the anon key as public and never weaken a policy to "make the UI work".
* Client-side route protection (`Shell.tsx`) only improves UX. Even if bypassed, staff-only tables return nothing without a valid staff session.
* Customer tracking needs an unguessable UUID token in addition to the reference. Treat tracking links like passwords.
* `/api/push` rejects any request without the correct `x-push-secret`.
* CSV export neutralises spreadsheet-formula injection (cells starting with `= + - @`).
* Review before going wider: add rate limiting for the anonymous RPCs (`track_repair`, `decide_quote`) at the Supabase / CDN level; keep `profiles.active` accurate when staff leave.

---

## 18. Known limitations and roadmap

* Payments are recorded as cash only in the UI.
* Loss handling is proportional (the technician bears the same percentage of a loss as of a profit). If the shop should absorb losses, change `finalize_invoice` and `lib/money.ts` together.
* Cancelled tickets' consumed parts are shown but not allocated to anyone.
* Shop overhead (rent, salaries) is out of scope: "profit" means price minus direct costs only.
* Dashboard aggregates are computed in the browser from full tables; move to SQL views / RPCs if data grows large.
* No automated tests. Highest-value first tests: `lib/money.ts` against `finalize_invoice`, and the status-transition rules.
* TypeScript `strict` is off; turning it on is a worthwhile hardening task.
* Single technician assumed in the UI; multi-technician payouts would need per-technician reports.

---

## 19. Conventions for contributors

* Business rules belong in Postgres functions; the UI only calls them and previews with `lib/money.ts`.
* New migration = new numbered file; grant execute only to `authenticated` (or `anon` if truly public) and `revoke … from public, anon` first.
* Wrap mixed Arabic/Latin/number text in `<bdi>` (or `iso()`).
* Keep admin button groups on one line (section 12).
* Run `npx tsc --noEmit` and `npm run build` before shipping.
* Arabic copy: Egyptian dialect, short, imperative, no jargon.

---

## 20. Retention layer

Six features that accumulate customer history or bring customers back. All of them are optional at runtime: until a migration is run, the page that needs it simply hides that section (the new admin panels and tracking cards fail soft). Run 011 first.

**CSS:** `app/plus.css` is the last layer (after `refine.css`); every class in it starts with `px-`.

### Warranty (011)
* Starts automatically when a ticket becomes `delivered` (trigger `t_bu_warranty`). Length = the ticket's own `warranty_days` → per-fault default (`warranty_defaults`) → shop default (`shop_settings.warranty_days`). Default 0 = no warranty until you set one in Settings. **Nothing is back-filled** for tickets delivered earlier.
* Cover text = `shop_settings.warranty_cover` (default «نفس العطل ونفس القطعة»). No other terms are invented. States: active / soon (inside `warranty_soon_days`) / expired / void (voiding is internal; the customer never sees the reason).
* Customer taps «عندي نفس المشكلة تاني» → `claim_warranty()` stores one open claim and opens WhatsApp with receipt, device and warranty pre-filled. The dashboard shows «ضمان: محتاج فحص»; on the ticket you accept (opens a follow-up) or reject.
* Follow-up ticket: `is_warranty = true`, `parent_ticket_id` = the original, an **approved quotation of 0**. `finalize_invoice` is untouched: revenue 0, profit = −costs, so the cost appears in «فين بخسر؟» (tagged «ضمان») and nothing counts as new revenue. A follow-up never starts a new warranty.

### Device passport (012)
* A device = IMEI (14–16 digits) when present, otherwise customer + brand + model. New tickets are linked by trigger `t_bi_device`; existing ones were back-filled by the migration. A phone that changes hands keeps its history; the passport's owner becomes the newest customer.
* `part_tier` (`original` / `premium` / `standard` → «أصلي» / «تجاري عالي الجودة» / «تجاري») and `part_used` are set per repair on the ticket page.
* **Privacy rules (public passport).** `public_passport(token)` returns: brand/model, **last 4 IMEI digits only**, service dates, work done, part + quality, warranty state, and before/after photos **only where `show_in_gallery` is true**. It never returns name, phone, address, full IMEI, prices, costs, profit, complaint or internal notes. Wrong token, unknown token and switched-off passport return the identical JSON. The page sets `noindex` and `no-referrer`. The customer switches it off or rotates the link from the tracking page (needs ref + tracking token **and** being the current owner); staff can switch it off on the ticket. New passports are **on** by default; to make them opt-in change the default of `devices.passport_public` to `false`.

### Progress updates (013)
Up to 3 Cloudinary photos + a ≤200-character note per update, shown newest-first inside «مشوار جهازك» (240 px thumbnails, lazy; with Data Saver / 2G a photo loads only on tap). Customer-visible by design. «حفظ وابعت واتساب» opens a wa.me link; there is no customer push (push is staff-only). Video is not implemented.

### Reminders (014)
Rules per fault (Settings). Defaults inserted by the migration: battery 180 days, water 30, screen 7 (edit freely). Created at delivery only when the ticket has a fault chosen. «تذكيرات النهارده» lists what is due; WhatsApp is a wa.me link you send yourself. «تم / لاحقًا / متفعش». **Returned** is derived, not stored: the same customer opened a new ticket within 14 days after you tapped «تم».

### Price estimator (015)
`/estimate` shows min–max per quality tier from `price_table`; with no row it says «هنقولك السعر بعد ما نشوف الجهاز». Nothing is seeded. `estimate_stats` is an anonymous per-day counter (model, fault, hits, WhatsApp taps) with no IP or identifier. Because anon can create new model/fault combinations, rate-limit `price_estimate` at the CDN (as for the other anon RPCs, section 17) and prune with `delete from estimate_stats where day < current_date - 120;`. Adding a fault slug means updating `is_known_fault()` (011) as well as the `fault_known` check (010).

### Referral and loyalty (016)
Every customer has a `referral_code`. At intake, the optional «كود الإحالة» (inside the extra details) links a **new** customer once (`link_referral`). When that customer's first delivered job has revenue > 0, both sides get `reward_value` (EGP, or points × `point_value`); 0 = off. One reward per referred customer (unique index), no self-referral (same id or same last-10 phone digits), append-only `reward_ledger` (accountant/owner read). The balance is stored in EGP; "points" are a display convention.
**Redeeming** is a staff action on an open ticket with an approved price: it writes a new approved quotation version (`amount − x`, `discount + x`) and a negative ledger row (idempotency key). Because `finalize_invoice` reads the latest approved quotation, the discount lowers revenue and is shared with the technician by the normal percentage. If you want the shop to carry it alone, change `finalize_invoice` (see section 18). Migration 016 also narrows `customers` INSERT/UPDATE grants to `full_name, phone, email, notes`.

### Dependency added
`qrcode-generator` (MIT, ~20 kB, no dependencies), imported dynamically so it is only downloaded when someone opens a QR. It draws one SVG path on the client.

