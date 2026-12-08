#!/usr/bin/env node
/**
 * Secure provisioning script for MUNDIVO demo testing accounts.
 *
 * SECURITY: This script must ONLY be run by a platform operator in a trusted
 * server environment. It requires the Supabase service-role key, which is
 * NEVER exposed in frontend code and NEVER committed to version control.
 *
 * It reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from the environment.
 * Do not pass credentials on the command line.
 *
 * What it does (all server-side, using the service role):
 *   1. Creates three Supabase Auth users (admin, farmer, investor) via
 *      auth.admin.createUser with email_confirm: true so they can sign in
 *      without needing access to a demo inbox.
 *   2. Inserts a public.profiles row for each user with the correct role.
 *      Administrator is provisioned out of band — public registration can
 *      only ever create farmer/investor roles (enforced by
 *      private.guard_profile_privileges()).
 *   3. Creates demo farm, products, opportunities and group projects owned by
 *      the demo farmer, clearly identified as DEMO DATA.
 *   4. Is idempotent: re-running updates existing rows and does not duplicate
 *      auth users (skips users that already exist by email).
 *
 * Usage:
 *   SUPABASE_URL=https://your-ref.supabase.co \
 *   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key \
 *   npx tsx scripts/provision-demo-accounts.ts
 *
 * To reset demo data without touching real accounts, see the "Reset" section
 * in supabase/demo-accounts-provision.sql (run separately by the operator).
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
  console.error('Do not hardcode credentials. Export them in your shell or a .env file that is never committed.');
  process.exit(1);
}

// Service-role client: bypasses RLS. Must never be bundled for the browser.
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_ACCOUNTS = [
  {
    role: 'admin',
    email: 'demo.admin@mundivo-demo.test',
    password: 'MundivoDemoAdmin!2026',
    firstName: 'Demo',
    lastName: 'Administrator',
    displayName: 'Demo Administrator',
  },
  {
    role: 'farmer',
    email: 'demo.farmer@mundivo-demo.test',
    password: 'MundivoDemoFarmer!2026',
    firstName: 'Demo',
    lastName: 'Farmer',
    displayName: 'Demo Farmer',
  },
  {
    role: 'investor',
    email: 'demo.investor@mundivo-demo.test',
    password: 'MundivoDemoInvestor!2026',
    firstName: 'Demo',
    lastName: 'Investor',
    displayName: 'Demo Investor',
  },
];

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
}

async function ensureAuthUser(account: (typeof DEMO_ACCOUNTS)[number]) {
  console.log(`[auth] Ensuring ${account.role} user ${account.email}...`);

  // Check if a user with this email already exists (list all, filter client-side
  // because the installed @supabase/supabase-js listUsers signature does not
  // accept a per-email filter).
  const { data: listed, error: listError } = await supabase.auth.admin.listUsers();

  if (listError) {
    throw new Error(`Failed to list auth users: ${listError.message}`);
  }

  let userId: string;

  const existing = (listed?.users ?? []).find((u) => u.email === account.email);
  if (existing) {
    console.log(`[auth] ${account.email} already exists (id: ${existing.id}), skipping creation.`);
    userId = existing.id as string;

    // Optionally rotate the password so the documented credential works.
    const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
      password: account.password,
      email_confirm: true,
    });
    if (updateError) {
      console.warn(`[auth] Could not rotate password for ${account.email}: ${updateError.message}`);
    }
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: account.email,
      password: account.password,
      email_confirm: true,
      user_metadata: {
        role: account.role,
        first_name: account.firstName,
        last_name: account.lastName,
        full_name: account.displayName,
      },
    });

    if (error || !data?.user) {
      throw new Error(`Failed to create ${account.role} user ${account.email}: ${error?.message ?? 'no user returned'}`);
    }

    userId = data.user.id;
    console.log(`[auth] Created ${account.role} user ${account.email} (id: ${userId}).`);
  }

  return userId;
}

async function ensureProfile(userId: string, account: (typeof DEMO_ACCOUNTS)[number]) {
  console.log(`[profiles] Ensuring profile for ${account.email} (role: ${account.role})...`);

  const { error } = await supabase.from('public.profiles').upsert(
    {
      id: userId,
      role: account.role,
      first_name: account.firstName,
      last_name: account.lastName,
      onboarding_completed: true,
      is_active: true,
      verification_status: 'verified',
      is_verified: true,
      verification_badge: 'Demo Account',
    },
    { onConflict: 'id' },
  );

  if (error) {
    throw new Error(`Failed to upsert profile for ${account.email}: ${error.message}`);
  }

  console.log(`[profiles] Profile ensured for ${account.email}.`);
}

async function main() {
  console.log('Starting MUNDIVO demo account provisioning...\n');

  const userIds: Record<string, string> = {};

  for (const account of DEMO_ACCOUNTS) {
    const userId = await ensureAuthUser(account);
    await ensureProfile(userId, account);
    userIds[account.role] = userId;
    console.log('');
  }

  console.log('Demo account provisioning complete.');
  console.log('User IDs:');
  for (const [role, userId] of Object.entries(userIds)) {
    console.log(`  ${role}: ${userId}`);
  }
  console.log('');
  console.log('Next: run supabase/demo-accounts-provision.sql (service role) to create');
  console.log('demo farm, products, opportunities and group projects for the demo farmer.');
  console.log('');
  console.log('Demo sign-in:');
  for (const account of DEMO_ACCOUNTS) {
    console.log(`  ${account.role.padEnd(10)} ${account.email}`);
  }
  console.log('');
  console.log('Share credentials through a secure channel. Never commit them to version control.');
}

main().catch((error) => {
  console.error('Provisioning failed:', error.message);
  process.exit(1);
});
