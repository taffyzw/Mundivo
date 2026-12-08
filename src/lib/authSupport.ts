import { isInstalledApp, MUNDIVO_WEB_ORIGIN } from './platform';

/**
 * Authentication helpers shared by the sign-up, sign-in and password-reset
 * screens. Keeping the redirect URL and the error translation in one place
 * prevents the screens from drifting apart and makes the behaviour testable
 * without a live Supabase project.
 */

export type AuthAction =
  | 'signup'
  | 'login'
  | 'reset-password'
  | 'resend-confirmation'
  | 'update-password';

export interface AuthErrorDescription {
  /** Safe, user-facing message. */
  message: string;
  /** Offer a "resend confirmation email" action. */
  canResendConfirmation: boolean;
  /** The email is already registered; guide the user to sign in/reset. */
  alreadyRegistered: boolean;
  /** The email provider is rate limiting sends. */
  rateLimited: boolean;
  /** Raw upstream detail for diagnostics; never render it directly. */
  detail: string;
}

const DEFAULT_WEB_APP_URL = MUNDIVO_WEB_ORIGIN;

const PENDING_AUTH_FLOW_KEY = 'mundivo_pending_auth_flow';
const PENDING_AUTH_FLOW_TTL_MS = 24 * 60 * 60 * 1000;

export type PendingAuthFlow = {
  flow: 'signup' | 'recovery';
  email: string;
  startedAt: number;
};

/**
 * Supabase's PKCE redirect only contains `?code=...`; it does not preserve the
 * `type=signup` / `type=recovery` marker from the email link. Remember which
 * flow this browser started so an email callback can be interpreted correctly
 * even when the client has already exchanged the code before React mounts.
 */
export function markPendingAuthFlow(flow: PendingAuthFlow['flow'], email = ''): void {
  if (typeof window === 'undefined') return;
  try {
    const value: PendingAuthFlow = { flow, email: email.trim().toLowerCase(), startedAt: Date.now() };
    window.localStorage.setItem(PENDING_AUTH_FLOW_KEY, JSON.stringify(value));
  } catch (error) {
    console.warn('Unable to remember the pending authentication flow:', error);
  }
}

export function readPendingAuthFlow(now = Date.now()): PendingAuthFlow | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PENDING_AUTH_FLOW_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingAuthFlow> | null;
    if (!parsed || (parsed.flow !== 'signup' && parsed.flow !== 'recovery')) return null;
    if (typeof parsed.startedAt !== 'number' || now - parsed.startedAt > PENDING_AUTH_FLOW_TTL_MS) {
      window.localStorage.removeItem(PENDING_AUTH_FLOW_KEY);
      return null;
    }
    return {
      flow: parsed.flow,
      email: typeof parsed.email === 'string' ? parsed.email : '',
      startedAt: parsed.startedAt,
    };
  } catch (error) {
    console.warn('Ignoring malformed pending authentication flow:', error);
    return null;
  }
}

export function clearPendingAuthFlow(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PENDING_AUTH_FLOW_KEY);
  } catch (error) {
    console.warn('Unable to clear the pending authentication flow:', error);
  }
}

/**
 * The URL Supabase should send users back to after they click a confirmation
 * or password-reset link.
 *
 * Web builds use the current origin so previews and local development keep
 * working (the origin still has to be listed in Supabase's redirect allow
 * list). Native Android builds cannot receive a web redirect, so they use
 * `VITE_SITE_URL` or the canonical deployed site.
 */
export function getAuthRedirectUrl(): string {
  const configured = typeof import.meta.env?.VITE_SITE_URL === 'string'
    ? import.meta.env.VITE_SITE_URL.trim()
    : '';
  const base = configured
    || (typeof window !== 'undefined' && !isInstalledApp
      ? window.location.origin
      : DEFAULT_WEB_APP_URL);
  return base.replace(/\/+$/, '');
}

interface AuthErrorLike {
  message?: unknown;
  code?: unknown;
  status?: unknown;
}

/**
 * Keep diagnostics useful without writing credentials, tokens or full email
 * addresses to the browser console. This is only for local support logs; the
 * user-facing message never includes the upstream detail.
 */
export function redactAuthDiagnostic(value: string): string {
  return value
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[redacted-token]')
    .replace(/\bsb_(?:publishable|secret)_[A-Za-z0-9_-]+\b/g, '[redacted-key]')
    .replace(/\bBearer\s+[A-Za-z0-9._-]+\b/gi, 'Bearer [redacted]');
}

function normalizeAuthError(error: unknown) {
  if (typeof error === 'string') {
    return { message: error, lower: error.toLowerCase(), code: '', status: 0 };
  }
  const value = (error ?? {}) as AuthErrorLike;
  const message = typeof value.message === 'string' ? value.message : '';
  const code = typeof value.code === 'string' ? value.code : '';
  const status = typeof value.status === 'number' ? value.status : 0;
  return { message, lower: message.toLowerCase(), code, status };
}

/**
 * Translate Supabase's auth errors into accurate messages.
 *
 * The reported "Error sending confirmation email" is a mailer failure from
 * Supabase (SMTP is missing, misconfigured, restricted, or rate limited). It
 * is explicitly not reported as a successful registration.
 */
export function describeAuthError(error: unknown, action: AuthAction): AuthErrorDescription {
  const { message, lower, code, status } = normalizeAuthError(error);
  const detail = code ? `${code}: ${message}` : message;

  const result = (overrides: Partial<AuthErrorDescription>): AuthErrorDescription => ({
    message: '',
    canResendConfirmation: false,
    alreadyRegistered: false,
    rateLimited: false,
    detail,
    ...overrides,
  });

  const network = lower.includes('failed to fetch')
    || lower.includes('fetch failed')
    || lower.includes('load failed')
    || lower.includes('networkerror')
    || lower.includes('network request failed')
    || lower.includes('network');

  const rateLimited = code === 'over_email_send_rate_limit'
    || code === 'over_request_rate_limit'
    || code === 'over_sms_send_rate_limit'
    || status === 429
    || lower.includes('rate limit')
    || lower.includes('too many requests');

  const notAuthorized = code === 'email_address_not_authorized'
    || lower.includes('email address not authorized')
    || (status === 403 && lower.includes('authorized'));

  // Supabase reports SMTP/conformation-mail failures in several ways. Keep
  // these recognisable so the form never falls back to the generic message and
  // the user is told that account creation did not finish because of email
  // delivery. None of these strings are rendered directly.
  const deliveryFailed = lower.includes('error sending confirmation email')
    || lower.includes('error sending recovery email')
    || lower.includes('error sending magic link')
    || lower.includes('error sending email')
    || lower.includes('failed to send confirmation email')
    || lower.includes('unable to send confirmation email')
    || (code === 'unexpected_failure' && (
      lower.includes('sending')
      || lower.includes('confirmation email')
      || lower.includes('smtp')
      || lower.includes('mailer')
    ))
    || (status === 500 && lower.includes('email') && lower.includes('delivery'));

  const invalidEmail = code === 'email_address_invalid'
    || lower.includes('invalid email')
    || lower.includes('email address is invalid');

  const alreadyRegistered = code === 'user_already_exists'
    || code === 'email_exists'
    || lower.includes('already registered')
    || lower.includes('already exists');

  const alreadyConfirmed = code === 'email_already_confirmed'
    || code === 'user_already_confirmed'
    || lower.includes('email already confirmed')
    || lower.includes('already confirmed');

  const userNotFound = code === 'user_not_found'
    || lower.includes('user not found')
    || lower.includes('email not found');

  const notConfirmed = code === 'email_not_confirmed'
    || lower.includes('email not confirmed')
    || lower.includes('email not verified');

  const invalidCredentials = code === 'invalid_credentials'
    || lower.includes('invalid login credentials')
    || lower.includes('invalid credentials');

  const weakPassword = code === 'weak_password'
    || lower.includes('weak password')
    || lower.includes('password should be');

  const expired = code === 'otp_expired'
    || code === 'flow_state_expired'
    || lower.includes('expired')
    || lower.includes('invalid token')
    || lower.includes('token has expired');

  const signupDisabled = code === 'signup_disabled'
    || lower.includes('signups not allowed')
    || lower.includes('signup is disabled')
    || lower.includes('signups are disabled');

  const redirectProblem = lower.includes('invalid url')
    || (lower.includes('redirect') && (
      lower.includes('invalid')
      || lower.includes('not allowed')
      || lower.includes('allow list')
      || lower.includes('allowlist')
    ));

  const samePassword = code === 'same_password'
    || lower.includes('different from the old password');

  if (network) {
    return result({
      message: 'Unable to reach the authentication service. Check your internet connection and try again.',
    });
  }

  if (rateLimited) {
    return result({
      message: action === 'reset-password'
        ? 'Too many password reset emails have been requested. Please wait a few minutes before trying again.'
        : 'Too many emails have been requested. Please wait a few minutes before trying again.',
      rateLimited: true,
    });
  }

  if (notAuthorized) {
    return result({
      message: 'Mundivo cannot deliver email to this address yet. Please contact Mundivo support so email delivery can be enabled for your address.',
    });
  }

  if (deliveryFailed) {
    const messages: Record<AuthAction, string> = {
      signup: 'We could not send your confirmation email, so registration did not finish. This is an email delivery problem, not a mistake on your part. If your account was created, request another confirmation email below; otherwise try again shortly or contact Mundivo support.',
      login: 'We could not complete sign-in because a confirmation email could not be sent. Please try again shortly.',
      'reset-password': 'We could not send the password reset email right now. Please try again shortly; if it keeps happening, contact Mundivo support.',
      'resend-confirmation': 'We could not resend the confirmation email right now. Please try again shortly; if it keeps happening, contact Mundivo support.',
      'update-password': 'We could not update your password because a required email could not be sent. Please request a new reset link.',
    };
    return result({
      message: messages[action],
      canResendConfirmation: action === 'signup' || action === 'login',
    });
  }

  if (invalidEmail) {
    return result({ message: 'Enter a valid email address and try again.' });
  }

  if (alreadyConfirmed) {
    return result({
      message: 'This email address is already confirmed. Sign in with your password, or use "Forgot password?" if you need to reset it.',
    });
  }

  if (userNotFound) {
    return result({
      message: action === 'reset-password'
        ? 'No Mundivo account is registered for this email address.'
        : 'No unconfirmed Mundivo account was found for this email address. Create an account first, or sign in if you already confirmed your email.',
    });
  }

  if (alreadyRegistered) {
    return result({
      message: 'An account already exists for this email. Sign in with your password, or use "Forgot password?" if you need to reset it.',
      alreadyRegistered: true,
    });
  }

  if (notConfirmed) {
    return result({
      message: 'Your email address has not been confirmed yet. Check your inbox and spam folder, or request a new confirmation email.',
      canResendConfirmation: action === 'login' || action === 'signup',
    });
  }

  if (invalidCredentials) {
    return result({ message: 'Email or password is incorrect. Check both and try again.' });
  }

  if (weakPassword) {
    return result({ message: 'Choose a stronger password: at least 12 characters, including upper-case, lower-case, and a number.' });
  }

  if (samePassword) {
    return result({ message: 'Choose a password that is different from your current password.' });
  }

  if (expired) {
    return result({
      message: action === 'update-password'
        ? 'This password reset link is no longer valid. It may have expired or already been used. Please request a new one.'
        : 'This link has expired or has already been used. Please request a new confirmation email and try again.',
    });
  }

  if (signupDisabled) {
    return result({ message: 'New account registration is temporarily unavailable. Please try again later or contact Mundivo support.' });
  }

  if (redirectProblem) {
    return result({ message: 'Email links are not configured for this site yet. Please contact Mundivo support so they can allow this address in Supabase.' });
  }

  // A 5xx or an unclassified Supabase `unexpected_failure` is not a user
  // mistake. Never leave the user with the generic fallback when the service
  // itself failed; the raw upstream message is kept in `detail` for support.
  if (status >= 500 || code === 'unexpected_failure') {
    return result({
      message: action === 'signup'
        ? 'Mundivo could not finish creating your account because the account service is temporarily unavailable. Please try again in a few minutes. If it continues, contact Mundivo support.'
        : 'Mundivo could not complete this request because the authentication service is temporarily unavailable. Please try again in a few minutes.',
    });
  }

  const fallbacks: Record<AuthAction, string> = {
    signup: 'We could not create your account. Please try again. If the problem continues, contact Mundivo support.',
    login: 'We could not sign you in. Please try again.',
    'reset-password': 'We could not send a password reset email. Please try again.',
    'resend-confirmation': 'We could not resend the confirmation email. Please try again.',
    'update-password': 'We could not update your password. Please request a new reset link and try again.',
  };
  return result({ message: fallbacks[action] });
}

/**
 * Supabase deliberately returns an obfuscated user with an empty `identities`
 * array when an already-registered email signs up again. Treat that as a
 * duplicate instead of showing a false "check your email" success state.
 */
export function isDuplicateSignupResult(data: unknown): boolean {
  const user = (data as { user?: { identities?: unknown } | null } | null)?.user;
  return Array.isArray(user?.identities) && user.identities.length === 0;
}

export type RegistrationRole = 'farmer' | 'investor';

export interface RegistrationInput {
  email: string;
  password: string;
  fullName: string;
  role: RegistrationRole;
  redirectUrl: string;
}

export type RegistrationResult =
  | { status: 'signed-in'; email: string }
  | { status: 'confirm-email'; email: string }
  | { status: 'duplicate'; email: string };

interface RegistrationErrorLike {
  message?: unknown;
  code?: unknown;
  status?: unknown;
}

interface SignUpResponse {
  data?: {
    user?: { identities?: unknown[] } | null;
    session?: unknown;
  } | null;
  error?: RegistrationErrorLike | null;
}

/**
 * The smallest surface of `supabase.auth.signUp` used by registration. Taking
 * it as an argument keeps the sign-up flow unit-testable without constructing a
 * live Supabase client or sending a real confirmation email.
 */
export type RegistrationSignUp = (credentials: {
  email: string;
  password: string;
  options: {
    data: Record<string, string>;
    emailRedirectTo: string;
  };
}) => Promise<SignUpResponse>;

/** Split the display name once so metadata and the profile row agree. */
export function buildRegistrationMetadata(fullName: string, role: RegistrationRole) {
  const nameParts = fullName.split(/\s+/).filter(Boolean);
  return {
    first_name: nameParts[0] || '',
    last_name: nameParts.slice(1).join(' '),
    full_name: fullName,
    role,
  };
}

/**
 * Perform the complete auth.signUp exchange and classify its three valid UI
 * outcomes. Unknown errors are rethrown for `describeAuthError` to translate;
 * no password, token or raw database detail is retained in the result.
 */
export async function registerAccount(
  signUp: RegistrationSignUp,
  input: RegistrationInput,
): Promise<RegistrationResult> {
  const email = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();
  const { data, error } = await signUp({
    email,
    password: input.password,
    options: {
      data: buildRegistrationMetadata(fullName, input.role),
      emailRedirectTo: input.redirectUrl,
    },
  });

  if (error) throw error;

  if (isDuplicateSignupResult(data)) {
    return { status: 'duplicate', email };
  }

  if (!data?.session) {
    return { status: 'confirm-email', email };
  }

  return { status: 'signed-in', email };
}
