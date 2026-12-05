# CRM setup (Supabase)

The CRM lives at `/crm`. Data, logins, invoice PDFs and website enquiries are stored in Supabase.

## 1. Create the project

1. Create a free project at https://supabase.com (pick the closest region, e.g. Frankfurt or London).
2. **SQL Editor → New query** → paste all of `supabase/schema.sql` → **Run**.

## 2. Lock down sign-in (invite only)

**Authentication → Sign In / Providers**
- Email provider: enabled.
- **Allow new users to sign up: OFF.** (Even if this is ever switched on by mistake, new accounts get no role and see nothing.)

**Authentication → URL Configuration**
- Site URL: `https://visionsprint.co.za/crm`
- Redirect URLs: add `https://visionsprint.co.za/crm`, `https://www.visionsprint.co.za/crm` and `http://localhost:5173/crm`

## 3. Connect the website

Supabase → **Project Settings → API**: copy the Project URL and the `anon` public key into
`.env.local` (local) and Cloudflare → **Workers & Pages → (the site) → Settings → Variables and Secrets** (live, for Production and Preview):

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

Then redeploy (Deployments → Retry deployment, or push a commit): Vite bakes these in at build time, so a rebuild is required. Never use the `service_role` key in the website.

## 4. Make yourself CEO

1. **Authentication → Users → Invite user** → your email. Open the email, set your password.
2. SQL Editor (only needed once, for the first CEO):
   ```sql
   update public.profiles set role = 'CEO', full_name = 'Your Name' where email = 'you@example.com';
   ```
3. Sign in at `/crm`.

## 5. Invite the team

Dashboard → **Authentication → Users → Invite user**. When they've set a password they appear on the
CRM **Team** page under "Waiting for a role"; the CEO picks their role there.

| Role | Sees |
|------|------|
| CEO | Everything + assigns roles |
| COO, CTO | Everything incl. invoices, expenses, tax, settings |
| CMO, Software Engineer | Leads, outreach, enquiries, calendar, team (no finance) |

## 6. Bring existing data in

CRM → **Settings → Import file**: your backup or `vision-sprint-leads-import.json`.
If you used the CRM before it went online, the same page shows **Import data saved in this browser**.

## 7. Reply to enquiries from Gmail

The **Reply** button on Enquiries sends from the Google account you pick in Google's popup
(use visionsprintt@gmail.com). It only appears once a Client ID is set.

1. https://console.cloud.google.com → create a project → **APIs & Services → Library** → enable **Gmail API**.
2. **OAuth consent screen**: External, app name "Vision Sprint CRM", add scope `.../auth/gmail.send`,
   and add every team member who will send mail under **Test users**.
3. **Credentials → Create credentials → OAuth client ID** → Web application.
   Authorized JavaScript origins: `https://visionsprint.co.za`, `https://www.visionsprint.co.za`, `http://localhost:5173`.
4. Copy the Client ID into `.env.local` and Cloudflare (then redeploy):
   ```
   VITE_GOOGLE_CLIENT_ID=....apps.googleusercontent.com
   ```
   The Client ID is public; there is no client secret to store.

The reply text lives in `src/crm/replyTemplate.js`; replace it with your template.

## How invoices stay immutable

- Drafts are editable. **Issue** freezes the client and business details, saves a print-only PDF
  to storage, and locks the invoice.
- The database rejects any change to an issued invoice except marking it paid/unpaid, and rejects deleting it.
- Storage has no update/delete permission on invoice PDFs, so the archived file can't be replaced.
- To correct an issued invoice, issue a new one (a credit-note feature can be added later).
