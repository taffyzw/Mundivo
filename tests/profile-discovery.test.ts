import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mapDiscoveryProfile } from '../src/lib/profileDiscovery';

describe('mapDiscoveryProfile', () => {
  it('maps a safe discovery row into a User', () => {
    const user = mapDiscoveryProfile({
      id: '11111111-1111-1111-1111-111111111111',
      role: 'investor',
      display_name: 'Tariro Moyo',
      city: 'Harare',
      avatar_url: 'https://example.com/avatar.jpg',
      bio: 'Investing in agriculture',
      verification_status: 'verified',
      is_verified: true,
      onboarding_completed: true,
    });

    assert.ok(user);
    assert.equal(user?.id, '11111111-1111-1111-1111-111111111111');
    assert.equal(user?.role, 'investor');
    assert.equal(user?.name, 'Tariro Moyo');
    assert.equal(user?.city, 'Harare');
    assert.equal(user?.email, '');
    assert.equal(user?.phone, '');
    assert.equal(user?.verified, true);
  });

  it('rejects non-discoverable roles', () => {
    assert.equal(mapDiscoveryProfile({
      id: '22222222-2222-2222-2222-222222222222',
      role: 'admin',
      display_name: 'Admin',
      city: null,
      avatar_url: null,
      bio: null,
      verification_status: null,
      is_verified: null,
      onboarding_completed: true,
    }), null);
  });

  it('generates an avatar fallback when none is provided', () => {
    const user = mapDiscoveryProfile({
      id: '33333333-3333-3333-3333-333333333333',
      role: 'farmer',
      display_name: 'Farai Nyoni',
      city: null,
      avatar_url: null,
      bio: null,
      verification_status: null,
      is_verified: null,
      onboarding_completed: true,
    });

    assert.ok(user);
    assert.match(user?.avatar || '', /ui-avatars\.com/);
    assert.equal(user?.city, 'Zimbabwe');
  });
});