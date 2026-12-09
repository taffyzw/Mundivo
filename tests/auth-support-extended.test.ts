import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getAuthRedirectUrl,
  isDuplicateSignupResult,
  redactAuthDiagnostic,
} from '../src/lib/authSupport';

describe('auth redirect URL', () => {
  it('falls back to the canonical Mundivo web origin outside a browser', () => {
    assert.equal(getAuthRedirectUrl(), 'https://mundivo.netlify.app');
  });
});

describe('duplicate signup detection', () => {
  it('treats an empty identities array as a duplicate registration', () => {
    assert.equal(isDuplicateSignupResult({ user: { identities: [] } }), true);
  });

  it('does not treat a populated identities array as a duplicate', () => {
    assert.equal(isDuplicateSignupResult({ user: { identities: [{ id: 'identity-1' }] } }), false);
  });

  it('does not treat a missing user as a duplicate', () => {
    assert.equal(isDuplicateSignupResult({}), false);
    assert.equal(isDuplicateSignupResult(null), false);
  });
});

describe('auth diagnostic redaction', () => {
  it('redacts JWT-shaped tokens', () => {
    const token = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.signaturepart';
    const redacted = redactAuthDiagnostic(`Authorization failed: ${token}`);
    assert.doesNotMatch(redacted, /eyJhbGciOiJIUzI1NiJ9/);
    assert.match(redacted, /\[redacted-token\]/);
  });

  it('leaves non-sensitive text intact', () => {
    assert.equal(redactAuthDiagnostic('Network timeout while contacting auth service'), 'Network timeout while contacting auth service');
  });
});