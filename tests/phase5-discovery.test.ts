import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  filterDiscoveryProfiles,
  isDemoUserId,
  mapDiscoveryProfile,
} from '../src/lib/profileDiscovery';

describe('trusted discovery verification', () => {
  it('uses the trusted row verification state instead of spoofed metadata', () => {
    const user = mapDiscoveryProfile({
      id: '11111111-1111-1111-1111-111111111111',
      role: 'farmer',
      display_name: 'Farai Nyoni',
      city: 'Harare',
      avatar_url: null,
      bio: null,
      verification_status: 'pending',
      is_verified: false,
      onboarding_completed: true,
    });

    assert.ok(user);
    assert.equal(user?.verified, false);
    assert.equal(user?.verificationStatus, 'pending');
  });

  it('marks a trusted verified profile as verified', () => {
    const user = mapDiscoveryProfile({
      id: '22222222-2222-2222-2222-222222222222',
      role: 'investor',
      display_name: 'Tariro Moyo',
      city: 'Bulawayo',
      avatar_url: null,
      bio: null,
      verification_status: 'verified',
      is_verified: true,
      onboarding_completed: true,
    });

    assert.ok(user);
    assert.equal(user?.verified, true);
    assert.equal(user?.verificationStatus, 'verified');
  });
});

describe('discovery privacy', () => {
  it('does not expose email or phone fields', () => {
    const user = mapDiscoveryProfile({
      id: '33333333-3333-3333-3333-333333333333',
      role: 'farmer',
      display_name: 'Test Farmer',
      city: 'Harare',
      avatar_url: null,
      bio: null,
      verification_status: 'pending',
      is_verified: false,
      onboarding_completed: true,
    });

    assert.ok(user);
    assert.equal(user?.email, '');
    assert.equal(user?.phone, '');
  });
});

describe('real versus demo users', () => {
  it('identifies demo IDs', () => {
    assert.equal(isDemoUserId('user_farmer_1'), true);
    assert.equal(isDemoUserId('demo-investor-1'), true);
    assert.equal(isDemoUserId('11111111-1111-1111-1111-111111111111'), false);
  });
});

describe('discovery filtering', () => {
  const users = [
    mapDiscoveryProfile({
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      role: 'farmer',
      display_name: 'Farai Nyoni',
      city: 'Harare',
      avatar_url: null,
      bio: null,
      verification_status: 'pending',
      is_verified: false,
      onboarding_completed: true,
    })!,
    mapDiscoveryProfile({
      id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      role: 'investor',
      display_name: 'Tariro Moyo',
      city: 'Bulawayo',
      avatar_url: null,
      bio: null,
      verification_status: 'verified',
      is_verified: true,
      onboarding_completed: true,
    })!,
  ];

  it('filters by role', () => {
    assert.equal(filterDiscoveryProfiles(users, { role: 'farmer' }).length, 1);
    assert.equal(filterDiscoveryProfiles(users, { role: 'investor' }).length, 1);
  });

  it('filters by name', () => {
    assert.equal(filterDiscoveryProfiles(users, { search: 'Tariro' }).length, 1);
  });

  it('filters by location', () => {
    assert.equal(filterDiscoveryProfiles(users, { search: 'Bulawayo' }).length, 1);
  });

  it('returns an empty array when no profiles match', () => {
    assert.deepEqual(filterDiscoveryProfiles(users, { search: 'NoMatch' }), []);
  });
});