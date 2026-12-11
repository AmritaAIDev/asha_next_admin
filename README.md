# Asha Admin

Admin console for Asha Phase 1. Staff use it to set up organizations (colleges), their counselors
and High-risk contacts, choose alert channels, send test alerts, activate an organization, and
watch the delivery log.

It is a Next.js (App Router) and TypeScript app, the same stack as `asha-registration`.
It is separate from `Asha_Frontend`, and talks to the same Django backend (`Asha_Backend`).

> The backend for this is in Asha_Backend (`/api/console/`, the `organizations` app). Status and
> what is still open (real SMS / WhatsApp gateways): [`docs/BACKEND_CHANGES.md`](docs/BACKEND_CHANGES.md).
> `USE_MOCK=true` still runs the console on sample data with no backend.

## Run it

Needs Node.js 22+.

```bash
cd Asha-Admin
npm install
copy .env.example .env.local

# Sample data, no backend (password demo1234)
# .env.local: NEXT_PUBLIC_USE_MOCK=true
npm run dev                    # http://localhost:6003

# Against local Django: set NEXT_PUBLIC_USE_MOCK=false
# localhost → http://localhost:8000 automatically
npm run build && npm start
```

**Which server it talks to** follows Asha_Frontend's rules (`src/lib/config.ts`).
Set `NEXT_PUBLIC_API_BASE_URL` or open the app through `/console/`; localhost uses
`http://localhost:8000`, otherwise the committed production URL
(`https://asha-be.amritaai.org`, same as Asha_Frontend).

**Where it is served:** local tunnel `http://localhost:5500/console/` (and the ngrok URL + `/console/`),
see `Asha_Backend/docs/LOCAL_NGROK_TUNNEL.md`; GCP Nginx snippet in
`Asha_Backend/docs/GCP_DEPLOYMENT_CONFIGURATION.md`. `/admin/` stays Django's admin.

**Connection to Asha_Frontend:** the code you give a college in the console is what students type in the
"College code" field when they register (app and website) or on their Profile screen. Their risk alerts
then go to that college's counselor and contacts, and show up in this console's delivery log.

**Two sign-ins.** Superadmin (organizations, counselors, delivery log, message simulator) is at
`/superadmin`. Sample sign-in: any username, password `demo1234`. Username `student` shows the
"no console access" error. Five wrong passwords lock sign-in for 15 minutes.

Student coordinators sign in at `/login` (sample password `coord1234`) and add students at
`/students`: name, age group, class (optional), gender, and language. That list stays in the browser.

Simulated delivery: a number ending in **0** fails on WhatsApp ("number not on WhatsApp"), and one ending in **00** also
fails on SMS. Reloading the page resets everything. The **Message simulator** page shows what each phone received (sample alerts included).

**Against the real backend:** run `docker compose up -d --build` and `migrate` in Asha_Backend, then
sign in with an account that has `is_staff = True` (`python manage.py createsuperuser`). Port 6003 is
already allowed by CORS. SMS and WhatsApp go to the backend's **simulator** by default (nothing reaches a phone);
open **Message simulator** in the console to see what each number received. To check the whole flow from a terminal:

## Screens (storyboard frames)

| Route | Screen | Frame |
|---|---|---|
| `/superadmin` | Superadmin login (staff only, lockout message, idle sign-out) | A1 |
| `/superadmin/organizations` | Organizations list, search, status filter | A2 |
| `/superadmin/organizations/new` | Step 1 · Details (creates a Draft) | A3 |
| `/superadmin/organizations/:id/contacts` | Step 2 · Contacts, "Receives High-risk alerts" | A4 |
| `/superadmin/organizations/:id/counselors` | Step 3 · Counselors, primary/backup, consent check | A5 |
| `/superadmin/counselors/new?assignTo=:id` | Side path · Add counselor, then back to step 3 | A6 |
| `/superadmin/organizations/:id/alerts` | Step 4 · Alert channels + message preview | A7 |
| `/superadmin/organizations/:id/review` | Step 5 · Review, test alerts, activate | A8 |
| `/superadmin/organizations/:id` | Active organization: Overview / Details / Contacts / Counselors / Alert channels / Log tabs | A9 |
| `/superadmin/log` | Delivery log, red banner for failed High alerts, Resend | A10, A11 |
| `/superadmin/counselors`, `/superadmin/counselors/:id` | Counselors list and detail; deactivation blocked for an only primary | A12 |
| `/superadmin/simulator` | Message simulator: each number that got a simulated SMS / WhatsApp and what its phone shows (alerts and tests) | — |
| `/login` | Student coordinator sign-in | — |
| `/students` | Add students: name, age group, class (optional), gender, language | — |

A **Draft** organization always opens in the 5-step setup, on the step after the last one saved.
An **Active** or **Inactive** organization opens on tabs; the same forms are used, with a
"Save changes" button.

## Code layout

```
src/
  app/                         Next.js App Router pages and layouts
  components/                  console and public-site UI
  lib/                         API, configuration, session, types and validators
public/                        static images
docs/BACKEND_CHANGES.md        backend changes for the console
```

## Notes

* Console tokens use their own storage keys, so a staff member's student session in the same
  browser is never mixed with the console session.
* The console never shows message text. The delivery log shows only the `ASH-XXXX` reference.
