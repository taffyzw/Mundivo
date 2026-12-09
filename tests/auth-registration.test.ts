import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildRegistrationMetadata,
  describeAuthError,
  redactAuthDiagnostic,
  registerAccount,
  type RegistrationInput,
} from '../src/lib/authSupport';

const baseInput: RegistrationInput = {
  email: '  Investor.Test@Example.com ',
  password: 'StrongPassword123',
  fullName: 'Tariro Moyo',
  role: 'investor',
  redirectUrl: 'https://mundivo.netlify.app',
};

describe('registration metadata', () => {
  it('splits the display name and keeps the investor role', () => {
    assert.deepEqual(buildRegistrationMetadata('Tariro Moyo', 'investor'), {
      first_name: 'Tariro',
      last_name: 'Moyo',
      full_name: 'Tariro Moyo',
      role: 'investor',
    });
  });

  it('preserves farmer registration metadata', () => {
    assert.deepEqual(buildRegistrationMetadata('Farai Nyoni', 'farmer'), {
      first_name: 'Farai',
      last_name: 'Nyoni',
      full_name: 'Farai Nyoni',
      role: 'farmer',
    });
  });
});

describe('registerAccount', () => {
  it('completes an investor registration that returns a session', async () => {
    let captured: Parameters<Parameters<typeof registerAccount>[0]>[0] | undefined;

    const result = await registerAccount(async (credentials) => {
      captured = credentials;
      return {
        data: { user: { identities: [{ id: 'identity-1' }] }, session: { access_token: 'session-token' } },
        error: null,
      };
    }, baseInput);

    assert.deepEqual(result, { status: 'signed-in', email: 'investor.test@example.com' });
    assert.equal(captured?.email, 'investor.test@example.com');
    assert.equal(captured?.password, 'StrongPassword123');
    assert.equal(captured?.options.emailRedirectTo, 'https://mundivo.netlify.app');
    assert.deepEqual(captured?.options.data, {
      first_name: 'Tariro',
      last_name: 'Moyo',
      full_name: 'Tariro Moyo',
      role: 'investor',
    });
  });

  it('keeps farmer registration on the same successful path', async () => {
    let capturedRole = '';
    const result = await registerAccount(async (credentials) => {
      capturedRole = credentials.options.data.role;
      return {
        data: { user: { identities: [{ id: 'identity-1' }] }, session: { access_token: 'session-token' } },
        error: null,
      };
    }, { ...baseInput, role: 'farmer' });

    assert.equal(capturedRole, 'farmer');
    assert.equal(result.status, 'signed-in');
  });

  it('returns the confirmation state when Supabase requires email confirmation', async () => {
    const result = await registerAccount(async () => ({
      data: { user: { identities: [{ id: 'identity-1' }] }, session: null },
      error: null,
    }), baseInput);

    assert.deepEqual(result, { status: 'confirm-email', email: 'investor.test@example.com' });
  });

  it('does not report a duplicate signup as a success', async () => {
    const result = await registerAccount(async () => ({
      data: { user: { identities: [] }, session: null },
      error: null,
    }), baseInput);

    assert.deepEqual(result, { status: 'duplicate', email: 'investor.test@example.com' });
  });

  it('passes the upstream error to the caller without inventing a result', async () => {
    const upstream = {
      message: 'Error sending confirmation email',
      code: 'unexpected_failure',
      status: 500,
    };

    await assert.rejects(
      registerAccount(async () => ({ data: { user: null, session: null }, error: upstream }), baseInput),
      (error) => error === upstream,
    );
  });
});

describe('redactAuthDiagnostic', () => {
  it('removes email addresses, bearer tokens and Supabase keys from logs', () => {
    const redacted = redactAuthDiagnostic(
      'Failed for investor@example.com with Bearer abc.def.ghi and sb_secret_1234567890',
    );

    assert.doesNotMatch(redacted, /investor@example\.com/);
    assert.doesNotMatch(redacted, /abc\.def\.ghi/);
    assert.doesNotMatch(redacted, /sb_secret_1234567890/);
    assert.match(redacted, /\[redacted-email\]/);
    assert.match(redacted, /Bearer \[redacted\]/);
    assert.match(redacted, /\[redacted-key\]/);
  });
});

describe('describeAuthError', () => {
  it('identifies the exact Supabase confirmation-email failure', () => {
    const description = describeAuthError({
      message: 'Error sending confirmation email',
      code: 'unexpected_failure',
      status: 500,
    }, 'signup');

    assert.match(description.message, /confirmation email/i);
    assert.match(description.message, /registration did not finish/i);
    assert.equal(description.canResendConfirmation, true);
    assert.match(description.detail, /Error sending confirmation email/);
    assert.doesNotMatch(description.message, /unexpected_failure|SMTP|smtp|database/i);
  });

  it('recognises newer mailer failure wording', () => {
    const description = describeAuthError({
      message: 'Unexpected failure sending confirmation email',
      code: 'unexpected_failure',
      status: 500,
    }, 'signup');

    assert.match(description.message, /confirmation email/i);
    assert.equal(description.canResendConfirmation, true);
  });

  it('does not use the generic fallback for an unclassified server failure', () => {
    const description = describeAuthError({
      message: 'Database error saving new user',
      code: 'unexpected_failure',
      status: 500,
    }, 'signup');

    assert.match(description.message, /temporarily unavailable/i);
    assert.doesNotMatch(description.message, /Database error|new user|unexpected_failure/i);
  });

  it('keeps database details out of the user-facing fallback', () => {
    const description = describeAuthError({
      message: 'duplicate key value violates unique constraint "profiles_pkey"',
      code: '23505',
      status: 400,
    }, 'signup');

    assert.equal(
      description.message,
      'We could not create your account. Please try again. If the problem continues, contact Mundivo support.',
    );
    assert.doesNotMatch(description.message, /profiles_pkey|constraint|23505|database/i);
  });

  it('reports rate limiting without exposing the upstream payload', () => {
    const description = describeAuthError({
      message: 'email rate limit exceeded',
      code: 'over_email_send_rate_limit',
      status: 429,
    }, 'signup');

    assert.match(description.message, /too many emails/i);
    assert.equal(description.rateLimited, true);
    assert.doesNotMatch(description.message, /over_email_send_rate_limit|429/i);
  });
});
