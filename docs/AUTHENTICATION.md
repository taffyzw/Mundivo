# Mundivo authentication and email confirmation

This document covers the production configuration that Supabase needs outside
the repository, plus the behaviour implemented in the React client.

## Current diagnosis

The project's public Auth settings were checked with:

```bash
set -a; source .env.local; set +a
curl -sS "$VITE_SUPABASE_URL/auth/v1/settings" \
  -H "apikey: $VITE_SUPABASE_PUBLISHABLE_KEY"
```

The result showed:

- `disable_signup: false` — registration is enabled.
- `external.email: true` — email/password auth is enabled.
- `mailer_autoconfirm: false` — new users must confirm their email address.

A direct sign-up probe against the public Auth endpoint on 19 November 2026
returned the same result for both farmer and investor metadata:

```text
HTTP 500
{"code":500,"error_code":"unexpected_failure","msg":"Error sending confirmation email"}
```

A confirmation redirect to `https://mundivo.netlify.app` was accepted, and the
resend/recovery endpoints returned `200`; the failure is therefore not caused by
the investor role, profile trigger, onboarding, redirect allow list or React
validation. It occurs when Supabase Auth tries to send the confirmation email.
The usual causes, in order of likelihood:

1. Custom SMTP is not configured, and Supabase's built-in mailer refuses or
   rate-limits the recipient.
2. Custom SMTP credentials, host, port, TLS mode, sender address or sender
   domain are wrong.
3. The SMTP provider rejects the sender domain (SPF/DKIM/DMARC not verified) or
   the recipient address.
4. The project's email sending limit has been reached.
5. The redirect URL is not in the project's allow list, so Auth rejects the
   request before sending.

Check **Authentication → Logs** and the SMTP provider's delivery logs. Do not
assume the React code is at fault when this exact message appears.

## Required Supabase configuration

### 1. SMTP

In **Authentication → Emails → SMTP Settings**:

- Enable custom SMTP for production. The built-in mailer is intended for
  testing and has strict recipient/rate limits.
- Use a transactional provider such as Resend, Postmark, SendGrid, Amazon SES
  or an organisation SMTP server.
- Use port `465` with implicit TLS, or `587` with STARTTLS.
- Set the sender address on a domain whose SPF and DKIM records you control.
- Send a test message from the Supabase dashboard before testing registration.

If SMTP cannot be configured immediately, the application still reports the
failure accurately and offers a resend action once mail delivery is fixed. It
does not pretend that registration succeeded.

### 2. URL configuration

In **Authentication → URL Configuration**:

- **Site URL**: `https://mundivo.netlify.app`
- **Redirect URLs** must include:
  - `https://mundivo.netlify.app/**`
  - `https://*.netlify.app/**` if Netlify deploy previews are used
  - `http://localhost:5173/**` for Vite development
  - any additional production or staging origins

For native Android builds, set `VITE_SITE_URL` at build time to the canonical
web URL. The WebView origin cannot receive an email link, so the link must open
the public site first.

### 3. Email templates

The default confirmation and recovery templates work for a link opened in the
same browser that started the flow. To make confirmation work when the email is
opened on another device (for example, a phone or an in-app mail browser), use
the token-hash template instead of the PKCE `{{ .ConfirmationURL }}` link.

**Confirm signup** template:

```html
<h2>Confirm your Mundivo account</h2>
<p>Open this link to finish creating your account:</p>
<p>
  <a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email">
    Confirm email address
  </a>
</p>
```

**Reset password** template:

```html
<h2>Reset your Mundivo password</h2>
<p>
  <a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery">
    Choose a new password
  </a>
</p>
```

The client supports both link shapes:

- `?code=...` — PKCE, exchanged by `supabase-js` in the originating browser.
- `?token_hash=...&type=email|recovery` — verified by the client with
  `supabase.auth.verifyOtp`, works across devices.
- `?error=...` / `?error_description=...` — shown as an expired or invalid link
  with a resend path.

## What the client does now

- Reads the account role from sign-up metadata (`farmer` or `investor`) and
  stores `first_name`, `last_name`, `full_name` and `role` separately.
- Never accepts `admin` (or the non-public `buyer` role) from user-controlled
  metadata. Administrator roles are preserved from existing database profiles
  or provisioned out of band by an operator/service role.
- Creates a profile only if one does not already exist. Existing profiles,
  onboarding state and suspension state are not overwritten.
- Uses a data-preserving database trigger and backfill from
  `supabase/migrations/202611180001_profile_bootstrap_and_backfill.sql`.
- Detects Supabase's duplicate-sign-up response and shows a sign-in/reset path
  instead of a false "check your email" success.
- Reports mailer failures as registration failures and offers a resend action.
- Keeps the user on a confirmation screen after a successful sign-up, with a
  60-second resend cooldown.
- Remembers whether the browser started a signup or recovery flow, because PKCE
  callback URLs do not preserve the email link's `type` parameter.
- Restores the Supabase session on refresh and routes farmers, investors,
  buyers and administrators to the workspace stored in their profile.
- Clears account-scoped local state on sign-out without deleting auth users or
  database records.

## Database role hardening

Apply both profile migrations:

1. `supabase/migrations/202611180001_profile_bootstrap_and_backfill.sql`
2. `supabase/migrations/202611180002_profiles_rls_and_admin_guard.sql`

The second migration makes `private.is_admin()` authoritative from
`public.profiles` only (`role = 'admin'` and `is_active` not false). It never
reads `user_metadata` or other user-editable JWT claims. It also replaces any
legacy `public.profiles` policies with:

- read your own profile, or any profile when you are an active administrator;
- create only your own farmer/investor profile;
- edit your own names and onboarding state;
- change `role` or `is_active` only as an active administrator.

Legitimate administrators must therefore have an existing
`profiles.role = 'admin'` row with `is_active` not false. Suspended
administrators are intentionally not treated as administrators.

## Client verification

The registration exchange is covered by unit tests that do not send email:

```bash
npm test
```

They verify:

- investor and farmer metadata are preserved;
- a session response becomes `signed-in`;
- a confirmation-required response becomes `confirm-email`;
- Supabase's duplicate-user response is never shown as success;
- `Error sending confirmation email` and newer mailer wording map to the
  email-delivery message with a resend action;
- unclassified 5xx failures do not collapse to the generic fallback;
- email addresses, bearer tokens and Supabase keys are redacted from console
  diagnostics.

These tests cannot make Supabase send email. Registration remains unavailable
until the project's SMTP settings are corrected in the Supabase dashboard.

## Verification checklist

1. Apply the profile migrations in the Supabase SQL editor or with the CLI.
2. Configure custom SMTP and send a test email from Supabase.
3. Add the production and preview origins to the redirect allow list.
4. Register a new farmer with a real mailbox and confirm the link.
5. Register a new investor and confirm that the profile role is `investor`.
6. Sign out, refresh the page, and confirm the session is restored.
7. Sign in with an unconfirmed account and confirm the resend action appears.
8. Sign in with a wrong password and confirm the error is understandable.
9. Request a password reset and complete it from the email link.
10. Register the same email twice and confirm no duplicate profile or farm row is
    created.
