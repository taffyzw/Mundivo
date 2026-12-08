import { User, UserRole } from '../types';

export interface DiscoveryProfileRow {
  id: string;
  role: string;
  display_name: string | null;
  city: string | null;
  avatar_url: string | null;
  bio: string | null;
  verification_status: string | null;
  is_verified: boolean | null;
  onboarding_completed: boolean | null;
}

export function isDemoUserId(id: string): boolean {
  return /^(user_|demo[-_])/.test(String(id || ''));
}

export function filterDiscoveryProfiles(
  profiles: User[],
  options: { search?: string; role?: 'all' | 'farmer' | 'investor' } = {},
): User[] {
  const search = String(options.search || '').trim().toLowerCase();
  const role = options.role || 'all';

  return profiles.filter((profile) => {
    if (role !== 'all' && profile.role !== role) return false;
    if (!search) return true;
    return profile.name.toLowerCase().includes(search)
      || profile.city.toLowerCase().includes(search);
  });
}

export function mapDiscoveryProfile(row: DiscoveryProfileRow): User | null {
  if (!row || !row.id) return null;

  const role = String(row.role || '').trim().toLowerCase();
  if (role !== 'farmer' && role !== 'investor') return null;

  const name = String(row.display_name || '').trim() || 'Mundivo user';
  const avatar = String(row.avatar_url || '').trim() ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1B4332&color=fff&bold=true`;

  return {
    id: String(row.id),
    name,
    email: '',
    phone: '',
    role: role as UserRole,
    country: 'Zimbabwe',
    city: String(row.city || 'Zimbabwe'),
    avatar,
    bio: row.bio ? String(row.bio) : undefined,
    verified: Boolean(row.is_verified),
    verificationStatus: (row.verification_status || 'pending') as User['verificationStatus'],
    status: 'active',
    accountStatus: 'active',
    createdAt: undefined,
  };
}
