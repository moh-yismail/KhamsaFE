import { DataError } from './data-error';
import type { DataClient } from './client-types';
import type {
  AdminBusiness,
  AdminBusinessResponse,
  AdminBusinessesResponse,
  AdminOverviewResponse,
  AdminRewardsResponse,
  AdminUser,
  AdminUsersResponse,
  Business,
  BusinessDetailResponse,
  BusinessListResponse,
  CreateBusinessInput,
  EarnResponse,
  HomeResponse,
  ListResponse,
  Member,
  Membership,
  MembershipDetailResponse,
  OtpRequestResponse,
  ProviderDashboardResponse,
  ProviderRedeemResponse,
  PublicStats,
  RecordVisitResponse,
  RedeemResponse,
  Redemption,
  RedemptionStatus,
  Reward,
  RewardInput,
  StampClaim,
  StampClaimResponse,
  Transaction,
  TransactionType,
  User,
  UserRole,
  WheelPrize,
  WheelPrizeInput,
  WheelSpin,
  WheelSpinResponse,
} from './types';

const STORAGE_KEY = 'khamsa_mock_db_v1';

interface MockUser {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  roles: UserRole[];
  createdAt: string;
}

interface MockBusiness {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  category: string;
  description: string | null;
  logoUrl: string | null;
  bannerUrl?: string | null;
  address: string | null;
  phone: string | null;
  currency: string;
  pointsPerCurrency: number;
  visitTarget?: number;
  visitReward?: string | null;
  visitQrToken?: string;
  wheelEnabled?: boolean;
  wheelCost?: number;
  active?: boolean;
  createdAt: string;
}

interface MockReward {
  id: string;
  businessId: string;
  title: string;
  description: string | null;
  pointsCost: number;
  stock: number | null;
  active: boolean;
  createdAt: string;
}

interface MockMembership {
  id: string;
  userId: string;
  businessId: string;
  memberCode: string;
  points: number;
  lifetimePoints: number;
  visits?: number;
  visitsRedeemed?: number;
  joinedAt: string;
  lastActivityAt: string;
  lastVisitAt?: string;
}

interface MockTransaction {
  id: string;
  membershipId: string;
  businessId: string;
  rewardId: string | null;
  performedById: string | null;
  type: TransactionType;
  points: number;
  balanceAfter: number;
  note: string | null;
  createdAt: string;
}

interface MockRedemption {
  id: string;
  membershipId: string;
  businessId: string;
  rewardId: string;
  status: RedemptionStatus;
  pointsSpent: number;
  createdAt: string;
  fulfilledAt: string | null;
}

interface MockWheelPrize {
  id: string;
  businessId: string;
  label: string;
  points: number;
  rewardId: string | null;
  weight: number;
  active: boolean;
  createdAt: string;
}

interface MockWheelSpin {
  id: string;
  businessId: string;
  membershipId: string;
  prizeId: string;
  label: string;
  points: number;
  rewardId: string | null;
  createdAt: string;
}

interface MockStampClaim {
  id: string;
  businessId: string;
  membershipId: string;
  status: RedemptionStatus;
  createdAt: string;
  fulfilledAt: string | null;
}

interface MockDb {
  users: MockUser[];
  businesses: MockBusiness[];
  rewards: MockReward[];
  memberships: MockMembership[];
  transactions: MockTransaction[];
  redemptions: MockRedemption[];
  wheelPrizes: MockWheelPrize[];
  wheelSpins: MockWheelSpin[];
  stampClaims: MockStampClaim[];
}

let cache: MockDb | null = null;

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === null) cache = null;
  });
}

function newVisitQrToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

function now(): string {
  return new Date().toISOString();
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - Math.max(0, days));
  date.setHours(14, 0, 0, 0);
  return date.toISOString();
}

function newId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function persist(db: MockDb) {
  cache = db;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // storage can be unavailable in private mode
    }
  }
}

function getDb(): MockDb {
  if (cache) return cache;
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Omit<MockDb, 'users'> & {
          users: Array<MockUser & { primaryRole?: UserRole }>;
        };
        cache = {
          ...parsed,
          users: parsed.users.map(({ primaryRole, ...user }) => ({
            ...user,
            roles: user.roles?.length ? user.roles : primaryRole ? [primaryRole] : ['CLIENT'],
          })),
          memberships: (parsed.memberships ?? []).map((membership) => ({
            ...membership,
            visits: membership.visits ?? 0,
            visitsRedeemed: membership.visitsRedeemed ?? 0,
          })),
          wheelPrizes: parsed.wheelPrizes ?? [],
          wheelSpins: parsed.wheelSpins ?? [],
          stampClaims: parsed.stampClaims ?? [],
        };
        return cache;
      }
    } catch {
      // fall through to a fresh seed
    }
  }
  const db = seed();
  persist(db);
  return db;
}

function fail(message: string, code = 'REQUEST_FAILED', status = 400): never {
  throw new DataError(message, code, status);
}

function validateBannerUrl(value: string | null | undefined) {
  if (value === null || value === undefined) return;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    fail('Use an HTTP or HTTPS image URL', 'VALIDATION_ERROR');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    fail('Use an HTTP or HTTPS image URL', 'VALIDATION_ERROR');
  }
}

function normalizePhone(input: string): string {
  let digits = input.trim().replace(/[^\d+]/g, '');
  if (digits.startsWith('00')) digits = `+${digits.slice(2)}`;
  if (!digits.startsWith('+')) {
    if (digits.startsWith('966')) digits = `+${digits}`;
    else if (digits.startsWith('05')) digits = `+966${digits.slice(1)}`;
    else if (digits.startsWith('5') && digits.length === 9) digits = `+966${digits}`;
    else digits = `+${digits}`;
  }
  return digits;
}

function randomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let index = 0; index < 8; index += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

function uniqueCode(db: MockDb): string {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = randomCode();
    if (!db.memberships.some((membership) => membership.memberCode === code)) return code;
  }
  return randomCode();
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'business'
  );
}

function uniqueSlug(db: MockDb, name: string): string {
  const base = slugify(name);
  let slug = base;
  let suffix = 2;
  while (db.businesses.some((business) => business.slug === slug)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

function userFromToken(token: string): MockUser {
  const db = getDb();
  if (!token.startsWith('mock.')) fail('Your session expired — sign in again', 'INVALID_TOKEN', 401);
  const id = token.slice('mock.'.length);
  const user = db.users.find((entry) => entry.id === id);
  if (!user) fail('Your session expired — sign in again', 'INVALID_TOKEN', 401);
  return user;
}

function ownedBusiness(db: MockDb, user: MockUser): MockBusiness {
  const business = db.businesses.find((entry) => entry.ownerId === user.id);
  if (!business) {
    fail('Create a business to use the business dashboard', 'NO_BUSINESS', 403);
  }
  return business;
}

function requireAdmin(token: string): MockUser {
  const user = userFromToken(token);
  if (!user.roles.includes('ADMIN')) fail('Admin access required', 'FORBIDDEN', 403);
  return user;
}

function userView(user: MockUser): User {
  return { ...user };
}

function memberView(user: MockUser): Member {
  return { id: user.id, name: user.name, phone: user.phone, avatarUrl: user.avatarUrl };
}

function businessView(business: MockBusiness): Business {
  const db = getDb();
  return {
    ...business,
    bannerUrl: business.bannerUrl ?? null,
    visitTarget: business.visitTarget ?? 0,
    visitReward: business.visitReward ?? null,
    wheelEnabled: business.wheelEnabled ?? false,
    wheelCost: business.wheelCost ?? 0,
    active: business.active ?? true,
    memberCount: db.memberships.filter((membership) => membership.businessId === business.id).length,
    rewardCount: db.rewards.filter((reward) => reward.businessId === business.id && reward.active).length,
  };
}

function adminUserView(user: MockUser): AdminUser {
  const db = getDb();
  return {
    ...userView(user),
    membershipCount: db.memberships.filter((membership) => membership.userId === user.id).length,
    businessCount: db.businesses.filter((business) => business.ownerId === user.id).length,
  };
}

function adminBusinessView(business: MockBusiness): AdminBusiness {
  const db = getDb();
  const owner = db.users.find((user) => user.id === business.ownerId) ?? null;
  return {
    ...businessView(business),
    owner: owner ? userView(owner) : null,
  };
}

function rewardView(reward: MockReward): Reward {
  const db = getDb();
  return {
    ...reward,
    redemptionCount: db.redemptions.filter((redemption) => redemption.rewardId === reward.id).length,
  };
}

function activeRewards(db: MockDb, businessId: string): MockReward[] {
  return db.rewards
    .filter((reward) => reward.businessId === businessId && reward.active)
    .sort((a, b) => a.pointsCost - b.pointsCost);
}

function membershipView(membership: MockMembership): Membership {
  const db = getDb();
  const business = db.businesses.find((entry) => entry.id === membership.businessId);
  const user = db.users.find((entry) => entry.id === membership.userId);
  if (!business || !user) fail('Membership is missing its business or member', 'MEMBER_NOT_FOUND', 404);

  const rewards = activeRewards(db, business.id).filter(
    (reward) => reward.stock === null || reward.stock > 0,
  );
  const affordable = rewards.filter((reward) => reward.pointsCost <= membership.points);
  const next = rewards.find((reward) => reward.pointsCost > membership.points) ?? null;

  const visits = membership.visits ?? 0;
  const visitsRedeemed = membership.visitsRedeemed ?? 0;
  const stampTarget = business.visitTarget ?? 0;

  return {
    id: membership.id,
    memberCode: membership.memberCode,
    points: membership.points,
    lifetimePoints: membership.lifetimePoints,
    visits,
    visitsRedeemed,
    stampTarget,
    stampProgress: stampTarget > 0 ? visits % stampTarget : 0,
    stampsAvailable:
      stampTarget > 0 ? Math.max(0, Math.floor(visits / stampTarget) - visitsRedeemed) : 0,
    joinedAt: membership.joinedAt,
    lastActivityAt: membership.lastActivityAt,
    business: businessView(business),
    member: memberView(user),
    rewardsAvailable: affordable.length,
    nextReward: next ? rewardView(next) : null,
  };
}

function wheelPrizeView(prize: MockWheelPrize): WheelPrize {
  const db = getDb();
  const reward = db.rewards.find((entry) => entry.id === prize.rewardId) ?? null;
  return {
    ...prize,
    reward: reward ? rewardView(reward) : null,
  };
}

function wheelSpinView(spin: MockWheelSpin): WheelSpin {
  return { ...spin };
}

function stampClaimView(claim: MockStampClaim): StampClaim {
  const db = getDb();
  const business = db.businesses.find((entry) => entry.id === claim.businessId) ?? null;
  const membership = db.memberships.find((entry) => entry.id === claim.membershipId);
  const member = membership ? db.users.find((entry) => entry.id === membership.userId) ?? null : null;
  return {
    id: claim.id,
    businessId: claim.businessId,
    membershipId: claim.membershipId,
    status: claim.status,
    createdAt: claim.createdAt,
    fulfilledAt: claim.fulfilledAt,
    business: business ? businessView(business) : null,
    member: member ? memberView(member) : null,
  };
}

function activeWheelPrizes(db: MockDb, businessId: string): MockWheelPrize[] {
  return db.wheelPrizes.filter((prize) => prize.businessId === businessId && prize.active);
}

function transactionView(transaction: MockTransaction): Transaction {
  const db = getDb();
  const business = db.businesses.find((entry) => entry.id === transaction.businessId) ?? null;
  const reward = db.rewards.find((entry) => entry.id === transaction.rewardId) ?? null;
  const membership = db.memberships.find((entry) => entry.id === transaction.membershipId);
  const member = membership ? db.users.find((entry) => entry.id === membership.userId) ?? null : null;

  return {
    id: transaction.id,
    type: transaction.type,
    points: transaction.points,
    balanceAfter: transaction.balanceAfter,
    note: transaction.note,
    createdAt: transaction.createdAt,
    business: business ? businessView(business) : null,
    reward: reward ? rewardView(reward) : null,
    member: member ? memberView(member) : null,
    membershipId: transaction.membershipId,
  };
}

function redemptionView(redemption: MockRedemption): Redemption {
  const db = getDb();
  const reward = db.rewards.find((entry) => entry.id === redemption.rewardId) ?? null;
  const business = db.businesses.find((entry) => entry.id === redemption.businessId) ?? null;
  const membership = db.memberships.find((entry) => entry.id === redemption.membershipId);
  const member = membership ? db.users.find((entry) => entry.id === membership.userId) ?? null : null;

  return {
    id: redemption.id,
    status: redemption.status,
    pointsSpent: redemption.pointsSpent,
    createdAt: redemption.createdAt,
    fulfilledAt: redemption.fulfilledAt,
    membershipId: redemption.membershipId,
    reward: reward ? rewardView(reward) : null,
    business: business ? businessView(business) : null,
    member: member ? memberView(member) : null,
  };
}

function seed(): MockDb {
  const users: MockUser[] = [
    {
      id: 'user_omar',
      phone: '+966500000001',
      name: 'Omar Al-Harbi',
      email: 'omar@fivebeans.sa',
      avatarUrl: null,
      roles: ['CLIENT', 'PROVIDER'],
      createdAt: daysAgo(420),
    },
    {
      id: 'user_noura',
      phone: '+966500000010',
      name: 'Noura Al-Saud',
      email: null,
      avatarUrl: null,
      roles: ['CLIENT', 'PROVIDER'],
      createdAt: daysAgo(380),
    },
    {
      id: 'user_faisal',
      phone: '+966500000011',
      name: 'Faisal Al-Qahtani',
      email: null,
      avatarUrl: null,
      roles: ['CLIENT', 'PROVIDER'],
      createdAt: daysAgo(360),
    },
    {
      id: 'user_sara',
      phone: '+966500000002',
      name: 'Sara Al-Otaibi',
      email: 'sara@example.com',
      avatarUrl: null,
      roles: ['CLIENT'],
      createdAt: daysAgo(200),
    },
    {
      id: 'user_khalid',
      phone: '+966500000003',
      name: 'Khalid Al-Dosari',
      email: null,
      avatarUrl: null,
      roles: ['CLIENT'],
      createdAt: daysAgo(180),
    },
    {
      id: 'user_layla',
      phone: '+966500000004',
      name: 'Layla Al-Zahrani',
      email: null,
      avatarUrl: null,
      roles: ['CLIENT'],
      createdAt: daysAgo(160),
    },
    {
      id: 'user_yousef',
      phone: '+966500000005',
      name: 'Yousef Al-Mutairi',
      email: null,
      avatarUrl: null,
      roles: ['CLIENT'],
      createdAt: daysAgo(140),
    },
    {
      id: 'user_reem',
      phone: '+966500000006',
      name: 'Reem Al-Ghamdi',
      email: null,
      avatarUrl: null,
      roles: ['CLIENT'],
      createdAt: daysAgo(120),
    },
    {
      id: 'user_admin',
      phone: '+966500000099',
      name: 'Khamsa Admin',
      email: 'admin@khamsa.sa',
      avatarUrl: null,
      roles: ['ADMIN'],
      createdAt: daysAgo(500),
    },
  ];

  const businesses: MockBusiness[] = [
    {
      id: 'biz_five_beans',
      ownerId: 'user_omar',
      name: 'Five Beans Coffee',
      slug: 'five-beans-coffee',
      category: 'Coffee',
      description: 'Slow-roasted specialty coffee, baked daily in the heart of Riyadh.',
      logoUrl: null,
      address: 'Al Olaya, Riyadh',
      phone: '+966114000001',
      currency: 'SAR',
      pointsPerCurrency: 1,
      visitTarget: 3,
      visitReward: 'Free flat white on your 4th visit',
      wheelEnabled: true,
      wheelCost: 20,
      createdAt: daysAgo(400),
    },
    {
      id: 'biz_butter',
      ownerId: 'user_faisal',
      name: 'Butter & Crumb',
      slug: 'butter-and-crumb',
      category: 'Bakery',
      description: 'Laminated pastries, sourdough, and very good cake.',
      logoUrl: null,
      address: 'Al Malqa, Riyadh',
      phone: '+966114000002',
      currency: 'SAR',
      pointsPerCurrency: 1,
      visitTarget: 3,
      visitReward: 'Free donut on your 4th purchase',
      wheelEnabled: true,
      wheelCost: 10,
      createdAt: daysAgo(350),
    },
    {
      id: 'biz_glow',
      ownerId: 'user_noura',
      name: 'Glow Studio',
      slug: 'glow-studio',
      category: 'Beauty',
      description: 'A quiet studio for skin, hair, and a little time to yourself.',
      logoUrl: null,
      address: 'Al Safa, Jeddah',
      phone: '+966124000003',
      currency: 'SAR',
      pointsPerCurrency: 1.5,
      visitTarget: 5,
      visitReward: 'Free blowdry on your 6th visit',
      wheelEnabled: true,
      wheelCost: 30,
      createdAt: daysAgo(320),
    },
    {
      id: 'biz_pulse',
      ownerId: 'user_omar',
      name: 'Pulse Fitness',
      slug: 'pulse-fitness',
      category: 'Fitness',
      description: 'Strength and conditioning for every body. Open early, open late.',
      logoUrl: null,
      address: 'Al Nakheel, Riyadh',
      phone: '+966114000004',
      currency: 'SAR',
      pointsPerCurrency: 1,
      visitTarget: 10,
      visitReward: 'Free day pass on your 11th visit',
      wheelEnabled: true,
      wheelCost: 25,
      createdAt: daysAgo(280),
    },
    {
      id: 'biz_dune',
      ownerId: 'user_faisal',
      name: 'Dune Books',
      slug: 'dune-books',
      category: 'Retail',
      description: 'An independent bookshop with a small, deliberate shelf.',
      logoUrl: null,
      address: 'Al Bujairi, Riyadh',
      phone: '+966114000005',
      currency: 'SAR',
      pointsPerCurrency: 1,
      visitTarget: 3,
      visitReward: 'Free paperback on your 4th visit',
      createdAt: daysAgo(240),
    },
  ];

  const rewards: MockReward[] = [
    {
      id: 'rew_fb_espresso',
      businessId: 'biz_five_beans',
      title: 'Free espresso',
      description: 'A single shot, on us.',
      pointsCost: 80,
      stock: null,
      active: true,
      createdAt: daysAgo(300),
    },
    {
      id: 'rew_fb_flatwhite',
      businessId: 'biz_five_beans',
      title: 'Free flat white',
      description: 'Any milk, any size.',
      pointsCost: 120,
      stock: null,
      active: true,
      createdAt: daysAgo(290),
    },
    {
      id: 'rew_fb_beans',
      businessId: 'biz_five_beans',
      title: 'Bag of house beans',
      description: '250g, roasted this week.',
      pointsCost: 300,
      stock: 25,
      active: true,
      createdAt: daysAgo(280),
    },
    {
      id: 'rew_bc_cookie',
      businessId: 'biz_butter',
      title: 'Warm cookie',
      description: 'Dark chocolate, sea salt.',
      pointsCost: 60,
      stock: null,
      active: true,
      createdAt: daysAgo(260),
    },
    {
      id: 'rew_bc_croissant',
      businessId: 'biz_butter',
      title: 'Butter croissant',
      description: 'Baked twice a day.',
      pointsCost: 90,
      stock: null,
      active: true,
      createdAt: daysAgo(250),
    },
    {
      id: 'rew_bc_cake',
      businessId: 'biz_butter',
      title: 'Slice of cake',
      description: 'Ask what came out of the oven.',
      pointsCost: 250,
      stock: 12,
      active: true,
      createdAt: daysAgo(240),
    },
    {
      id: 'rew_gl_mask',
      businessId: 'biz_glow',
      title: 'Hair mask treatment',
      description: 'A 20-minute repair ritual.',
      pointsCost: 120,
      stock: null,
      active: true,
      createdAt: daysAgo(220),
    },
    {
      id: 'rew_gl_blowdry',
      businessId: 'biz_glow',
      title: 'Blowdry',
      description: 'Wash, dry, and finish.',
      pointsCost: 180,
      stock: null,
      active: true,
      createdAt: daysAgo(210),
    },
    {
      id: 'rew_gl_facial',
      businessId: 'biz_glow',
      title: 'Mini facial',
      description: 'Cleanse, mask, and glow.',
      pointsCost: 250,
      stock: 8,
      active: true,
      createdAt: daysAgo(200),
    },
    {
      id: 'rew_pf_daypass',
      businessId: 'biz_pulse',
      title: 'Day pass',
      description: 'One full day at the club.',
      pointsCost: 150,
      stock: null,
      active: true,
      createdAt: daysAgo(180),
    },
    {
      id: 'rew_pf_pt',
      businessId: 'biz_pulse',
      title: 'Personal training session',
      description: '60 minutes with a coach.',
      pointsCost: 400,
      stock: null,
      active: true,
      createdAt: daysAgo(170),
    },
    {
      id: 'rew_db_bookmark',
      businessId: 'biz_dune',
      title: 'Bookmark',
      description: 'Letterpress, made locally.',
      pointsCost: 40,
      stock: null,
      active: true,
      createdAt: daysAgo(160),
    },
    {
      id: 'rew_db_paperback',
      businessId: 'biz_dune',
      title: 'Paperback of your choice',
      description: 'From the staff picks table.',
      pointsCost: 150,
      stock: 30,
      active: true,
      createdAt: daysAgo(150),
    },
    {
      id: 'rew_db_tote',
      businessId: 'biz_dune',
      title: 'Canvas tote',
      description: 'Heavy cotton, one colour.',
      pointsCost: 220,
      stock: null,
      active: true,
      createdAt: daysAgo(140),
    },
  ];

  const wheelPrizes: MockWheelPrize[] = [
    { id: 'wp_fb_points_small', businessId: 'biz_five_beans', label: '25 bonus points', points: 25, rewardId: null, weight: 5, active: true, createdAt: daysAgo(90) },
    { id: 'wp_fb_points_big', businessId: 'biz_five_beans', label: '100 bonus points', points: 100, rewardId: null, weight: 2, active: true, createdAt: daysAgo(90) },
    { id: 'wp_fb_espresso', businessId: 'biz_five_beans', label: 'Free espresso', points: 0, rewardId: 'rew_fb_espresso', weight: 2, active: true, createdAt: daysAgo(90) },
    { id: 'wp_fb_nothing', businessId: 'biz_five_beans', label: 'Try again', points: 0, rewardId: null, weight: 3, active: true, createdAt: daysAgo(90) },
    { id: 'wp_bc_cookie', businessId: 'biz_butter', label: 'Free warm cookie', points: 0, rewardId: 'rew_bc_cookie', weight: 4, active: true, createdAt: daysAgo(80) },
    { id: 'wp_bc_points', businessId: 'biz_butter', label: '50 bonus points', points: 50, rewardId: null, weight: 3, active: true, createdAt: daysAgo(80) },
    { id: 'wp_bc_nothing', businessId: 'biz_butter', label: 'Try again', points: 0, rewardId: null, weight: 3, active: true, createdAt: daysAgo(80) },
    { id: 'wp_gl_blowdry', businessId: 'biz_glow', label: 'Free blowdry', points: 0, rewardId: 'rew_gl_blowdry', weight: 2, active: true, createdAt: daysAgo(70) },
    { id: 'wp_gl_points', businessId: 'biz_glow', label: '75 bonus points', points: 75, rewardId: null, weight: 4, active: true, createdAt: daysAgo(70) },
    { id: 'wp_gl_nothing', businessId: 'biz_glow', label: 'Try again', points: 0, rewardId: null, weight: 4, active: true, createdAt: daysAgo(70) },
    { id: 'wp_pf_points', businessId: 'biz_pulse', label: '40 bonus points', points: 40, rewardId: null, weight: 5, active: true, createdAt: daysAgo(60) },
    { id: 'wp_pf_daypass', businessId: 'biz_pulse', label: 'Free day pass', points: 0, rewardId: 'rew_pf_daypass', weight: 1, active: true, createdAt: daysAgo(60) },
    { id: 'wp_pf_nothing', businessId: 'biz_pulse', label: 'Try again', points: 0, rewardId: null, weight: 4, active: true, createdAt: daysAgo(60) },
  ];

  const db: MockDb = {
    users,
    businesses,
    rewards,
    memberships: [],
    transactions: [],
    redemptions: [],
    wheelPrizes,
    wheelSpins: [],
    stampClaims: [],
  };

  const membershipSeeds = [
    { id: 'mem_sara_fb', userId: 'user_sara', businessId: 'biz_five_beans', code: 'SARAFB01', points: 180, lifetime: 420, joined: 62, pending: false },
    { id: 'mem_sara_glow', userId: 'user_sara', businessId: 'biz_glow', code: 'SARAGL02', points: 95, lifetime: 95, joined: 28, pending: false },
    { id: 'mem_sara_butter', userId: 'user_sara', businessId: 'biz_butter', code: 'SARABC03', points: 12, lifetime: 64, joined: 18, pending: false },
    { id: 'mem_khalid_fb', userId: 'user_khalid', businessId: 'biz_five_beans', code: 'KHALFB01', points: 260, lifetime: 340, joined: 48, pending: true },
    { id: 'mem_khalid_pulse', userId: 'user_khalid', businessId: 'biz_pulse', code: 'KHALPF02', points: 40, lifetime: 90, joined: 21, pending: false },
    { id: 'mem_layla_glow', userId: 'user_layla', businessId: 'biz_glow', code: 'LAYLGL01', points: 340, lifetime: 340, joined: 75, pending: false },
    { id: 'mem_layla_fb', userId: 'user_layla', businessId: 'biz_five_beans', code: 'LAYLBK02', points: 75, lifetime: 75, joined: 12, pending: false },
    { id: 'mem_yousef_pulse', userId: 'user_yousef', businessId: 'biz_pulse', code: 'YOUSPF01', points: 55, lifetime: 155, joined: 33, pending: false },
    { id: 'mem_yousef_butter', userId: 'user_yousef', businessId: 'biz_butter', code: 'YOUSBC02', points: 30, lifetime: 90, joined: 15, pending: false },
    { id: 'mem_reem_dune', userId: 'user_reem', businessId: 'biz_dune', code: 'REEMDB01', points: 410, lifetime: 410, joined: 90, pending: false },
    { id: 'mem_reem_glow', userId: 'user_reem', businessId: 'biz_glow', code: 'REEMGL02', points: 150, lifetime: 250, joined: 40, pending: true },
  ];

  for (const seed of membershipSeeds) {
    const membership: MockMembership = {
      id: seed.id,
      userId: seed.userId,
      businessId: seed.businessId,
      memberCode: seed.code,
      points: seed.points,
      lifetimePoints: seed.lifetime,
      visits: Math.max(0, Math.round(seed.joined / 9)),
      visitsRedeemed: 0,
      joinedAt: daysAgo(seed.joined),
      lastActivityAt: daysAgo(seed.pending ? 1 : 5),
    };
    db.memberships.push(membership);

    const chunks = [Math.round(seed.lifetime * 0.4), Math.round(seed.lifetime * 0.35)];
    chunks.push(seed.lifetime - chunks[0] - chunks[1]);

    let balance = 0;
    chunks.forEach((amount, index) => {
      if (amount <= 0) return;
      balance += amount;
      db.transactions.push({
        id: newId('txn'),
        membershipId: membership.id,
        businessId: membership.businessId,
        rewardId: null,
        performedById: null,
        type: 'EARN',
        points: amount,
        balanceAfter: balance,
        note: index === 0 ? 'Welcome points' : 'Purchase',
        createdAt: daysAgo(Math.max(0, seed.joined - index * 7)),
      });
    });

    const redeemed = seed.lifetime - seed.points;
    if (redeemed > 0) {
      const reward = rewards.find((entry) => entry.businessId === seed.businessId);
      const createdAt = daysAgo(seed.pending ? 1 : 5);
      db.transactions.push({
        id: newId('txn'),
        membershipId: membership.id,
        businessId: membership.businessId,
        rewardId: reward?.id ?? null,
        performedById: null,
        type: 'REDEEM',
        points: -redeemed,
        balanceAfter: seed.points,
        note: reward ? `Redeemed ${reward.title}` : 'Points redeemed',
        createdAt,
      });
      if (reward) {
        db.redemptions.push({
          id: newId('red'),
          membershipId: membership.id,
          businessId: membership.businessId,
          rewardId: reward.id,
          status: seed.pending ? 'PENDING' : 'FULFILLED',
          pointsSpent: redeemed,
          createdAt,
          fulfilledAt: seed.pending
            ? null
            : new Date(new Date(createdAt).getTime() + 60 * 60 * 1000).toISOString(),
        });
      }
    }
  }

  return db;
}

function businessesForUser(db: MockDb, user: MockUser): Business[] {
  return db.businesses.filter((business) => business.ownerId === user.id).map(businessView);
}

export const mockClient: DataClient = {
  mode: 'mock',

  async requestOtp(phone: string): Promise<OtpRequestResponse> {
    return {
      ok: true,
      phone: normalizePhone(phone),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      devCode: '123456',
    };
  },

  async verifyOtp(phone: string, code: string) {
    if (!/^\d{6}$/.test(code)) fail('Enter the 6-digit code', 'INVALID_OTP');
    const db = getDb();
    const normalized = normalizePhone(phone);
    let user = db.users.find((entry) => entry.phone === normalized);

    if (!user) {
      user = {
        id: newId('user'),
        phone: normalized,
        name: `Guest ${normalized.slice(-4)}`,
        email: null,
        avatarUrl: null,
        roles: ['CLIENT'],
        createdAt: now(),
      };
      db.users.push(user);
      persist(db);
    }

    return {
      token: `mock.${user.id}`,
      user: userView(user),
      businesses: businessesForUser(db, user),
    };
  },

  async me(token: string) {
    const db = getDb();
    const user = userFromToken(token);
    return { user: userView(user), businesses: businessesForUser(db, user) };
  },

  async updateMe(token, input) {
    const db = getDb();
    const user = userFromToken(token);
    if (input.name !== undefined) user.name = input.name;
    if (input.email !== undefined) user.email = input.email;
    if (input.avatarUrl !== undefined) user.avatarUrl = input.avatarUrl;
    persist(db);
    return { user: userView(user) };
  },

  async home(token) {
    const db = getDb();
    const user = userFromToken(token);
    const memberships = db.memberships
      .filter((membership) => membership.userId === user.id)
      .sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
    const joined = new Set(memberships.map((membership) => membership.businessId));
    const membershipViews = memberships.map(membershipView);
    const memberIds = new Set(memberships.map((membership) => membership.id));

    const activity = db.transactions
      .filter((transaction) => memberIds.has(transaction.membershipId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6)
      .map(transactionView);

    const pendingRedemptions = db.redemptions
      .filter((redemption) => memberIds.has(redemption.membershipId) && redemption.status === 'PENDING')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
      .map(redemptionView);

    return {
      user: userView(user),
      memberships: membershipViews,
      businesses: db.businesses.filter((business) => !joined.has(business.id)).slice(0, 6).map(businessView),
      activity,
      pendingRedemptions,
      stats: {
        businesses: memberships.length,
        points: memberships.reduce((sum, membership) => sum + membership.points, 0),
        lifetimePoints: memberships.reduce((sum, membership) => sum + membership.lifetimePoints, 0),
        rewardsAvailable: membershipViews.reduce((sum, membership) => sum + membership.rewardsAvailable, 0),
      },
    } satisfies HomeResponse;
  },

  async discover(token, params) {
    const db = getDb();
    const user = userFromToken(token);
    const joined = new Set(
      db.memberships
        .filter((membership) => membership.userId === user.id)
        .map((membership) => membership.businessId),
    );
    return filterBusinesses(db, params, joined);
  },

  async publicBusinesses(params) {
    const db = getDb();
    return filterBusinesses(db, params);
  },

  async publicBusiness(slug) {
    const db = getDb();
    const business = db.businesses.find((entry) => entry.slug === slug);
    if (!business) fail('Business not found', 'BUSINESS_NOT_FOUND', 404);
    return {
      business: businessView(business),
      rewards: activeRewards(db, business.id).map(rewardView),
      membership: null,
    };
  },

  async publicStats() {
    const db = getDb();
    return {
      businesses: db.businesses.length,
      members: db.memberships.length,
      rewards: db.rewards.filter((reward) => reward.active).length,
    } satisfies PublicStats;
  },

  async businessDetail(token, slug) {
    const db = getDb();
    const user = userFromToken(token);
    const business = db.businesses.find((entry) => entry.slug === slug);
    if (!business) fail('Business not found', 'BUSINESS_NOT_FOUND', 404);
    const membership = db.memberships.find(
      (entry) => entry.userId === user.id && entry.businessId === business.id,
    );
    return {
      business: businessView(business),
      rewards: activeRewards(db, business.id).map(rewardView),
      membership: membership ? membershipView(membership) : null,
    } satisfies BusinessDetailResponse;
  },

  async join(token, businessId) {
    const db = getDb();
    const user = userFromToken(token);
    const business = db.businesses.find((entry) => entry.id === businessId);
    if (!business) fail('Business not found', 'BUSINESS_NOT_FOUND', 404);

    let membership = db.memberships.find(
      (entry) => entry.userId === user.id && entry.businessId === business.id,
    );
    if (!membership) {
      membership = {
        id: newId('mem'),
        userId: user.id,
        businessId: business.id,
        memberCode: uniqueCode(db),
        points: 0,
        lifetimePoints: 0,
        visits: 0,
        visitsRedeemed: 0,
        joinedAt: now(),
        lastActivityAt: now(),
      };
      db.memberships.push(membership);
      persist(db);
    }
    return { membership: membershipView(membership) };
  },

  async memberships(token) {
    const db = getDb();
    const user = userFromToken(token);
    return {
      items: db.memberships
        .filter((membership) => membership.userId === user.id)
        .sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt))
        .map(membershipView),
    } satisfies ListResponse<Membership>;
  },

  async membership(token, membershipId) {
    const db = getDb();
    const user = userFromToken(token);
    const membership = db.memberships.find(
      (entry) => entry.id === membershipId && entry.userId === user.id,
    );
    if (!membership) fail('Membership not found', 'MEMBERSHIP_NOT_FOUND', 404);

    return {
      membership: membershipView(membership),
      rewards: activeRewards(db, membership.businessId).map(rewardView),
      transactions: db.transactions
        .filter((transaction) => transaction.membershipId === membership.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(transactionView),
      redemptions: db.redemptions
        .filter((redemption) => redemption.membershipId === membership.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(redemptionView),
      wheelPrizes: activeWheelPrizes(db, membership.businessId).map(wheelPrizeView),
      wheelSpins: db.wheelSpins
        .filter((spin) => spin.membershipId === membership.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 10)
        .map(wheelSpinView),
      stampClaims: db.stampClaims
        .filter((claim) => claim.membershipId === membership.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 10)
        .map(stampClaimView),
    } satisfies MembershipDetailResponse;
  },

  async recordVisit(token, businessId, qrToken) {
    const db = getDb();
    const user = userFromToken(token);
    const business = db.businesses.find((entry) => entry.id === businessId);
    if (!business) fail('Business not found', 'BUSINESS_NOT_FOUND', 404);
    if (!business.visitQrToken || business.visitQrToken !== qrToken) {
      fail("This QR is no longer valid. Scan the provider's current QR code.", 'VISIT_QR_EXPIRED', 410);
    }
    if (business.active === false) {
      fail('This business is not accepting visits right now', 'BUSINESS_SUSPENDED', 403);
    }
    const target = business.visitTarget ?? 0;
    if (target <= 0 || !business.visitReward?.trim()) {
      fail('This business has not configured a visit prize yet', 'NO_VISIT_PROGRAM');
    }
    const joined = await mockClient.join(token, business.id);
    const membership = db.memberships.find(
      (entry) => entry.id === joined.membership.id && entry.userId === user.id,
    );
    if (!membership) fail('Membership not found', 'MEMBERSHIP_NOT_FOUND', 404);
    const current = now();
    const day = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Riyadh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(current));
    const dayStart = new Date(`${day}T00:00:00+03:00`);
    if (membership.lastVisitAt && new Date(membership.lastVisitAt) >= dayStart) {
      fail('You already recorded a visit here today. Come back tomorrow.', 'ALREADY_VISITED_TODAY', 409);
    }
    membership.visits = (membership.visits ?? 0) + 1;
    membership.lastVisitAt = current;
    membership.lastActivityAt = current;
    let claim: MockStampClaim | null = null;
    if (Math.floor(membership.visits / target) > (membership.visitsRedeemed ?? 0)) {
      membership.visitsRedeemed = (membership.visitsRedeemed ?? 0) + 1;
      claim = {
        id: newId('stamp'),
        businessId: business.id,
        membershipId: membership.id,
        status: 'PENDING',
        createdAt: current,
        fulfilledAt: null,
      };
      db.stampClaims.push(claim);
    }
    persist(db);
    return {
      membership: membershipView(membership),
      claim: claim ? stampClaimView(claim) : null,
      visitIncrement: 1,
    } satisfies RecordVisitResponse;
  },

  async redeem(token, membershipId, rewardId) {
    const db = getDb();
    const user = userFromToken(token);
    const membership = db.memberships.find(
      (entry) => entry.id === membershipId && entry.userId === user.id,
    );
    if (!membership) fail('Membership not found', 'MEMBERSHIP_NOT_FOUND', 404);
    return redeemIntoDb(db, membership, rewardId, false);
  },

  async claimStamp(token, membershipId) {
    const db = getDb();
    const user = userFromToken(token);
    const membership = db.memberships.find(
      (entry) => entry.id === membershipId && entry.userId === user.id,
    );
    if (!membership) fail('Membership not found', 'MEMBERSHIP_NOT_FOUND', 404);
    const business = db.businesses.find((entry) => entry.id === membership.businessId);
    if (!business) fail('Business not found', 'BUSINESS_NOT_FOUND', 404);

    const target = business.visitTarget ?? 0;
    if (target <= 0) {
      fail('This business does not have a visit reward yet', 'NO_VISIT_PROGRAM');
    }
    const visits = membership.visits ?? 0;
    const redeemed = membership.visitsRedeemed ?? 0;
    const available = Math.max(0, Math.floor(visits / target) - redeemed);
    if (available <= 0) {
      fail('Visit a few more times to unlock a free reward', 'NO_STAMP_REWARD', 409);
    }

    membership.visitsRedeemed = redeemed + 1;
    membership.lastActivityAt = now();
    const claim: MockStampClaim = {
      id: newId('stamp'),
      businessId: business.id,
      membershipId: membership.id,
      status: 'PENDING',
      createdAt: now(),
      fulfilledAt: null,
    };
    db.stampClaims.push(claim);
    persist(db);
    return { claim: stampClaimView(claim) } satisfies StampClaimResponse;
  },

  async spin(token, membershipId) {
    const db = getDb();
    const user = userFromToken(token);
    const membership = db.memberships.find(
      (entry) => entry.id === membershipId && entry.userId === user.id,
    );
    if (!membership) fail('Membership not found', 'MEMBERSHIP_NOT_FOUND', 404);
    const business = db.businesses.find((entry) => entry.id === membership.businessId);
    if (!business) fail('Business not found', 'BUSINESS_NOT_FOUND', 404);
    if (!business.wheelEnabled) fail('This business does not have a prize wheel', 'WHEEL_DISABLED');

    const prizes = activeWheelPrizes(db, business.id);
    if (prizes.length === 0) fail('The wheel has no prizes yet', 'NO_WHEEL_PRIZES');
    const cost = Math.max(0, business.wheelCost ?? 0);
    if (membership.points < cost) {
      fail('This member does not have enough points to spin', 'INSUFFICIENT_POINTS', 409);
    }

    const total = prizes.reduce((sum, prize) => sum + Math.max(1, prize.weight), 0);
    let roll = Math.random() * total;
    let prize = prizes[prizes.length - 1];
    for (const candidate of prizes) {
      roll -= Math.max(1, candidate.weight);
      if (roll < 0) {
        prize = candidate;
        break;
      }
    }

    if (cost > 0) membership.points -= cost;
    if (prize.points > 0) membership.points += prize.points;
    membership.lastActivityAt = now();

    const reward = prize.rewardId
      ? db.rewards.find((entry) => entry.id === prize.rewardId && entry.businessId === business.id)
      : null;
    const redemption = reward
      ? redeemPrizeIntoDb(db, membership, reward)
      : null;

    const transaction: MockTransaction = {
      id: newId('txn'),
      membershipId: membership.id,
      businessId: business.id,
      rewardId: reward?.id ?? null,
      performedById: user.id,
      type: 'WHEEL',
      points: prize.points - cost,
      balanceAfter: membership.points,
      note: `Wheel: ${prize.label}`,
      createdAt: now(),
    };
    db.transactions.push(transaction);

    const spin: MockWheelSpin = {
      id: newId('spin'),
      businessId: business.id,
      membershipId: membership.id,
      prizeId: prize.id,
      label: prize.label,
      points: prize.points,
      rewardId: reward?.id ?? null,
      createdAt: now(),
    };
    db.wheelSpins.push(spin);
    persist(db);

    return {
      prize: wheelPrizeView(prize),
      spin: wheelSpinView(spin),
      transaction: transactionView(transaction),
      redemption: redemption ? redemptionView(redemption) : null,
      membership: membershipView(membership),
    } satisfies WheelSpinResponse;
  },

  async activity(token, take = 30) {
    const db = getDb();
    const user = userFromToken(token);
    const membershipIds = new Set(
      db.memberships
        .filter((membership) => membership.userId === user.id)
        .map((membership) => membership.id),
    );
    return {
      items: db.transactions
        .filter((transaction) => membershipIds.has(transaction.membershipId))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, take)
        .map(transactionView),
    } satisfies ListResponse<Transaction>;
  },

  async providerBusiness(token) {
    const db = getDb();
    const user = userFromToken(token);
    return { business: businessView(ownedBusiness(db, user)) };
  },

  async visitQr(token) {
    const db = getDb();
    const business = ownedBusiness(db, userFromToken(token));
    if (!business.visitQrToken) {
      business.visitQrToken = newVisitQrToken();
      persist(db);
    }
    return { businessId: business.id, qrToken: business.visitQrToken };
  },

  async refreshVisitQr(token) {
    const db = getDb();
    const business = ownedBusiness(db, userFromToken(token));
    business.visitQrToken = newVisitQrToken();
    persist(db);
    return { businessId: business.id, qrToken: business.visitQrToken };
  },

  async createBusiness(token, input: CreateBusinessInput) {
    const db = getDb();
    const user = userFromToken(token);
    validateBannerUrl(input.bannerUrl);
    if (db.businesses.some((business) => business.ownerId === user.id)) {
      fail('You already have a business', 'BUSINESS_EXISTS', 409);
    }
    const business: MockBusiness = {
      id: newId('biz'),
      ownerId: user.id,
      name: input.name,
      slug: uniqueSlug(db, input.name),
      category: input.category,
      description: input.description ?? null,
      logoUrl: input.logoUrl ?? null,
      bannerUrl: input.bannerUrl ?? null,
      address: input.address ?? null,
      phone: input.phone ?? null,
      currency: input.currency ?? 'SAR',
      pointsPerCurrency: input.pointsPerCurrency ?? 1,
      visitTarget: input.visitTarget ?? 0,
      visitReward: input.visitReward ?? null,
      wheelEnabled: input.wheelEnabled ?? false,
      wheelCost: input.wheelCost ?? 0,
      createdAt: now(),
    };
    db.businesses.push(business);
    if (!user.roles.includes('PROVIDER')) user.roles = [...user.roles, 'PROVIDER'];
    persist(db);
    return { business: businessView(business) };
  },

  async updateBusiness(token, input) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    validateBannerUrl(input.bannerUrl);
    Object.assign(business, input);
    persist(db);
    return { business: businessView(business) };
  },

  async dashboard(token) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    const memberships = db.memberships.filter((membership) => membership.businessId === business.id);
    const transactions = db.transactions
      .filter((transaction) => transaction.businessId === business.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const redemptions = db.redemptions.filter((redemption) => redemption.businessId === business.id);

    return {
      business: businessView(business),
      stats: {
        members: memberships.length,
        pointsIssued: transactions
          .filter((transaction) => transaction.type === 'EARN')
          .reduce((sum, transaction) => sum + transaction.points, 0),
        outstandingPoints: memberships.reduce((sum, membership) => sum + membership.points, 0),
        lifetimePoints: memberships.reduce((sum, membership) => sum + membership.lifetimePoints, 0),
        redemptions: redemptions.length,
        pendingRedemptions: redemptions.filter((redemption) => redemption.status === 'PENDING').length,
        activeRewards: activeRewards(db, business.id).length,
      },
      recentTransactions: transactions.slice(0, 8).map(transactionView),
      pendingRedemptions: redemptions
        .filter((redemption) => redemption.status === 'PENDING')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5)
        .map(redemptionView),
      pendingStampClaims: db.stampClaims
        .filter((claim) => claim.businessId === business.id && claim.status === 'PENDING')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5)
        .map(stampClaimView),
      topMembers: [...memberships]
        .sort((a, b) => b.lifetimePoints - a.lifetimePoints)
        .slice(0, 5)
        .map(membershipView),
    } satisfies ProviderDashboardResponse;
  },

  async scan(token, input) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);

    const membership = db.memberships.find(
      (entry) =>
        entry.memberCode === input.code.trim().toUpperCase() &&
        entry.businessId === business.id,
    );

    if (!membership) fail('No member found for this code', 'MEMBER_NOT_FOUND', 422);
    return { membership: membershipView(membership) };
  },

  async customers(token, search) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    const term = (search ?? '').trim().toLowerCase();

    return {
      items: db.memberships
        .filter((membership) => membership.businessId === business.id)
        .filter((membership) => {
          if (!term) return true;
          const member = db.users.find((entry) => entry.id === membership.userId);
          return (
            membership.memberCode.toLowerCase().includes(term) ||
            (member?.name ?? '').toLowerCase().includes(term) ||
            (member?.phone ?? '').includes(term)
          );
        })
        .sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt))
        .map(membershipView),
    } satisfies ListResponse<Membership>;
  },

  async customer(token, membershipId) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    const membership = db.memberships.find(
      (entry) => entry.id === membershipId && entry.businessId === business.id,
    );
    if (!membership) fail('Member not found', 'MEMBER_NOT_FOUND', 404);

    return {
      membership: membershipView(membership),
      rewards: activeRewards(db, business.id).map(rewardView),
      transactions: db.transactions
        .filter((transaction) => transaction.membershipId === membership.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(transactionView),
      redemptions: db.redemptions
        .filter((redemption) => redemption.membershipId === membership.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(redemptionView),
      wheelPrizes: activeWheelPrizes(db, membership.businessId).map(wheelPrizeView),
      wheelSpins: db.wheelSpins
        .filter((spin) => spin.membershipId === membership.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 10)
        .map(wheelSpinView),
      stampClaims: db.stampClaims
        .filter((claim) => claim.membershipId === membership.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 10)
        .map(stampClaimView),
    } satisfies MembershipDetailResponse;
  },

  async earn(token, input) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    const membership = db.memberships.find(
      (entry) => entry.id === input.membershipId && entry.businessId === business.id,
    );
    if (!membership) fail('Member not found at this business', 'MEMBER_NOT_FOUND', 404);

    const earned = input.points ?? Math.max(1, Math.round((input.amount ?? 0) * business.pointsPerCurrency));
    if (!Number.isFinite(earned) || earned <= 0) fail('Points must be greater than zero', 'INVALID_POINTS');
    return applyEarn(db, membership, earned, input.note, user.id);
  },

  async adjust(token, input) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    const membership = db.memberships.find(
      (entry) => entry.id === input.membershipId && entry.businessId === business.id,
    );
    if (!membership) fail('Member not found at this business', 'MEMBER_NOT_FOUND', 404);
    if (!Number.isInteger(input.points) || input.points === 0) {
      fail('Adjustment must be a non-zero whole number', 'INVALID_POINTS');
    }
    if (membership.points + input.points < 0) {
      fail('This member does not have enough points', 'INSUFFICIENT_POINTS', 409);
    }

    membership.points += input.points;
    if (input.points > 0) membership.lifetimePoints += input.points;
    membership.lastActivityAt = now();

    const transaction: MockTransaction = {
      id: newId('txn'),
      membershipId: membership.id,
      businessId: business.id,
      rewardId: null,
      performedById: user.id,
      type: 'ADJUST',
      points: input.points,
      balanceAfter: membership.points,
      note: input.note,
      createdAt: now(),
    };
    db.transactions.push(transaction);
    persist(db);

    return {
      transaction: transactionView(transaction),
      membership: membershipView(membership),
    } satisfies EarnResponse;
  },

  async transactions(token, take = 50) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    return {
      items: db.transactions
        .filter((transaction) => transaction.businessId === business.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, take)
        .map(transactionView),
    } satisfies ListResponse<Transaction>;
  },

  async rewards(token) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    return {
      items: db.rewards
        .filter((reward) => reward.businessId === business.id)
        .sort((a, b) => Number(b.active) - Number(a.active) || a.pointsCost - b.pointsCost)
        .map(rewardView),
    } satisfies ListResponse<Reward>;
  },

  async createReward(token, input: RewardInput) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    const reward: MockReward = {
      id: newId('rew'),
      businessId: business.id,
      title: input.title,
      description: input.description ?? null,
      pointsCost: input.pointsCost,
      stock: input.stock ?? null,
      active: input.active ?? true,
      createdAt: now(),
    };
    db.rewards.push(reward);
    persist(db);
    return { reward: rewardView(reward) };
  },

  async updateReward(token, rewardId, input) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    const reward = db.rewards.find(
      (entry) => entry.id === rewardId && entry.businessId === business.id,
    );
    if (!reward) fail('Reward not found', 'REWARD_NOT_FOUND', 404);
    Object.assign(reward, input);
    persist(db);
    return { reward: rewardView(reward) };
  },

  async archiveReward(token, rewardId) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    const reward = db.rewards.find(
      (entry) => entry.id === rewardId && entry.businessId === business.id,
    );
    if (!reward) fail('Reward not found', 'REWARD_NOT_FOUND', 404);
    reward.active = false;
    persist(db);
    return { reward: rewardView(reward) };
  },

  async redemptions(token, status: 'ALL' | RedemptionStatus = 'ALL') {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    return {
      items: db.redemptions
        .filter((redemption) => redemption.businessId === business.id)
        .filter((redemption) => status === 'ALL' || redemption.status === status)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(redemptionView),
    } satisfies ListResponse<Redemption>;
  },

  async fulfill(token, redemptionId) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    const redemption = db.redemptions.find(
      (entry) => entry.id === redemptionId && entry.businessId === business.id,
    );
    if (!redemption) fail('Redemption not found', 'REDEMPTION_NOT_FOUND', 404);
    if (redemption.status !== 'PENDING') fail('This redemption is already handled', 'ALREADY_HANDLED', 409);
    redemption.status = 'FULFILLED';
    redemption.fulfilledAt = now();
    persist(db);
    return { redemption: redemptionView(redemption) };
  },

  async providerRedeem(token, membershipId, rewardId) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    const membership = db.memberships.find(
      (entry) => entry.id === membershipId && entry.businessId === business.id,
    );
    if (!membership) fail('Member not found', 'MEMBER_NOT_FOUND', 404);
    const result = redeemIntoDb(db, membership, rewardId, true);
    return {
      ...result,
      membership: membershipView(membership),
    } satisfies ProviderRedeemResponse;
  },

  async wheelPrizes(token) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    return {
      items: db.wheelPrizes
        .filter((prize) => prize.businessId === business.id)
        .sort(
          (a, b) =>
            Number(b.active) - Number(a.active) || a.createdAt.localeCompare(b.createdAt),
        )
        .map(wheelPrizeView),
    };
  },

  async createWheelPrize(token, input: WheelPrizeInput) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    if (
      input.rewardId &&
      !db.rewards.some((reward) => reward.id === input.rewardId && reward.businessId === business.id)
    ) {
      fail('Reward not found', 'REWARD_NOT_FOUND', 404);
    }
    if (input.points !== undefined && (!Number.isInteger(input.points) || input.points < 0)) {
      fail('Points must be a whole number', 'INVALID_POINTS');
    }
    if (input.weight !== undefined && (!Number.isInteger(input.weight) || input.weight < 1)) {
      fail('Weight must be at least 1', 'INVALID_WEIGHT');
    }
    const prize: MockWheelPrize = {
      id: newId('wp'),
      businessId: business.id,
      label: input.label,
      points: input.points ?? 0,
      rewardId: input.rewardId ?? null,
      weight: input.weight ?? 1,
      active: input.active ?? true,
      createdAt: now(),
    };
    db.wheelPrizes.push(prize);
    persist(db);
    return { prize: wheelPrizeView(prize) };
  },

  async updateWheelPrize(token, prizeId, input) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    const prize = db.wheelPrizes.find(
      (entry) => entry.id === prizeId && entry.businessId === business.id,
    );
    if (!prize) fail('Wheel prize not found', 'WHEEL_PRIZE_NOT_FOUND', 404);
    if (
      input.rewardId &&
      !db.rewards.some((reward) => reward.id === input.rewardId && reward.businessId === business.id)
    ) {
      fail('Reward not found', 'REWARD_NOT_FOUND', 404);
    }
    if (input.label !== undefined) prize.label = input.label;
    if (input.points !== undefined) prize.points = input.points;
    if (input.rewardId !== undefined) prize.rewardId = input.rewardId;
    if (input.weight !== undefined) prize.weight = input.weight;
    if (input.active !== undefined) prize.active = input.active;
    persist(db);
    return { prize: wheelPrizeView(prize) };
  },

  async deleteWheelPrize(token, prizeId) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    const index = db.wheelPrizes.findIndex(
      (entry) => entry.id === prizeId && entry.businessId === business.id,
    );
    if (index === -1) fail('Wheel prize not found', 'WHEEL_PRIZE_NOT_FOUND', 404);
    db.wheelPrizes.splice(index, 1);
    persist(db);
  },

  async stampClaims(token, status: 'ALL' | RedemptionStatus = 'ALL') {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    return {
      items: db.stampClaims
        .filter((claim) => claim.businessId === business.id)
        .filter((claim) => status === 'ALL' || claim.status === status)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(stampClaimView),
    };
  },

  async fulfillStampClaim(token, claimId) {
    const db = getDb();
    const user = userFromToken(token);
    const business = ownedBusiness(db, user);
    const claim = db.stampClaims.find(
      (entry) => entry.id === claimId && entry.businessId === business.id,
    );
    if (!claim) fail('Stamp reward not found', 'STAMP_CLAIM_NOT_FOUND', 404);
    if (claim.status !== 'PENDING') fail('This stamp reward is already handled', 'ALREADY_HANDLED', 409);
    claim.status = 'FULFILLED';
    claim.fulfilledAt = now();
    persist(db);
    return { claim: stampClaimView(claim) };
  },

  // Admin routes — protected by ADMIN role
  async adminOverview(token) {
    requireAdmin(token);
    const db = getDb();
    const admins = db.users.filter((user) => user.roles.includes('ADMIN'));
    const providers = db.users.filter((user) => user.roles.includes('PROVIDER'));
    const sortedBusinesses = [...db.businesses].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    const sortedUsers = [...db.users].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      stats: {
        businesses: db.businesses.length,
        activeBusinesses: db.businesses.filter((business) => business.active ?? true).length,
        suspendedBusinesses: db.businesses.filter((business) => !(business.active ?? true)).length,
        users: db.users.length,
        providers: providers.length,
        admins: admins.length,
        memberships: db.memberships.length,
        activeRewards: db.rewards.filter((reward) => reward.active).length,
        pointsIssued: db.transactions
          .filter((transaction) => transaction.type === 'EARN')
          .reduce((sum, transaction) => sum + transaction.points, 0),
        outstandingPoints: db.memberships.reduce((sum, membership) => sum + membership.points, 0),
        lifetimePoints: db.memberships.reduce(
          (sum, membership) => sum + membership.lifetimePoints,
          0,
        ),
        redemptions: db.redemptions.length,
        pendingRedemptions: db.redemptions.filter(
          (redemption) => redemption.status === 'PENDING',
        ).length,
      },
      recentBusinesses: sortedBusinesses.slice(0, 5).map(adminBusinessView),
      recentUsers: sortedUsers.slice(0, 5).map(adminUserView),
    } satisfies AdminOverviewResponse;
  },

  async adminUsers(token, search) {
    requireAdmin(token);
    const db = getDb();
    const term = (search ?? '').trim().toLowerCase();
    const users = term
      ? db.users.filter(
          (user) =>
            (user.name?.toLowerCase().includes(term) ?? false) ||
            user.phone.includes(term) ||
            (user.email?.toLowerCase().includes(term) ?? false),
        )
      : db.users;
    return {
      items: users.map(adminUserView),
    } satisfies AdminUsersResponse;
  },

  async adminBusinesses(token, search) {
    requireAdmin(token);
    const db = getDb();
    const term = (search ?? '').trim().toLowerCase();
    const businesses = term
      ? db.businesses.filter((business) => {
          const owner = db.users.find((user) => user.id === business.ownerId);
          return (
            business.name.toLowerCase().includes(term) ||
            business.category.toLowerCase().includes(term) ||
            (business.description ?? '').toLowerCase().includes(term) ||
            (business.address ?? '').toLowerCase().includes(term) ||
            (owner?.name ?? '').toLowerCase().includes(term) ||
            (owner?.phone ?? '').includes(term)
          );
        })
      : db.businesses;
    return {
      items: businesses.map(adminBusinessView),
    } satisfies AdminBusinessesResponse;
  },

  async adminBusiness(token, businessId) {
    requireAdmin(token);
    const db = getDb();
    const business = db.businesses.find((entry) => entry.id === businessId);
    if (!business) fail('Business not found', 'BUSINESS_NOT_FOUND', 404);
    const memberships = db.memberships
      .filter((membership) => membership.businessId === businessId)
      .sort((a, b) => b.lifetimePoints - a.lifetimePoints);
    const transactions = db.transactions
      .filter((transaction) => transaction.businessId === businessId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return {
      business: adminBusinessView(business),
      stats: {
        members: memberships.length,
        rewards: db.rewards.filter((reward) => reward.businessId === businessId).length,
        pointsIssued: transactions
          .filter((transaction) => transaction.type === 'EARN')
          .reduce((sum, transaction) => sum + transaction.points, 0),
        outstandingPoints: memberships.reduce((sum, membership) => sum + membership.points, 0),
        lifetimePoints: memberships.reduce(
          (sum, membership) => sum + membership.lifetimePoints,
          0,
        ),
        pendingRedemptions: db.redemptions.filter(
          (redemption) => redemption.businessId === businessId && redemption.status === 'PENDING',
        ).length,
      },
      recentTransactions: transactions.slice(0, 15).map(transactionView),
      topMembers: memberships.slice(0, 8).map(membershipView),
    } satisfies AdminBusinessResponse;
  },

  async adminRewards(token, businessId) {
    requireAdmin(token);
    const db = getDb();
    return {
      items: db.rewards
        .filter((reward) => !businessId || reward.businessId === businessId)
        .map(rewardView),
    } satisfies AdminRewardsResponse;
  },

  async adminUsersCreate(token, input) {
    requireAdmin(token);
    const db = getDb();
    const phone = normalizePhone(input.phone);
    if (db.users.some((user) => user.phone === phone)) {
      fail('A user with that phone already exists', 'PHONE_TAKEN', 409);
    }
    const user: MockUser = {
      id: newId('user'),
      phone,
      name: input.name ?? null,
      email: null,
      avatarUrl: null,
      roles: input.roles?.length ? input.roles : ['CLIENT'],
      createdAt: now(),
    };
    db.users.push(user);
    persist(db);
    return { user: userView(user) };
  },

  async adminUsersUpdate(token, userId, input) {
    requireAdmin(token);
    const db = getDb();
    const user = db.users.find((entry) => entry.id === userId);
    if (!user) fail('User not found', 'USER_NOT_FOUND', 404);
    if (input.phone) user.phone = normalizePhone(input.phone);
    if (input.name !== undefined) user.name = input.name;
    if (input.roles) user.roles = input.roles;
    persist(db);
    return { user: userView(user) };
  },

  async adminUsersDelete(token, userId) {
    const admin = requireAdmin(token);
    const db = getDb();
    if (admin.id === userId) {
      fail('You cannot delete your own admin account', 'CANNOT_DELETE_SELF', 400);
    }
    const index = db.users.findIndex((entry) => entry.id === userId);
    if (index === -1) fail('User not found', 'USER_NOT_FOUND', 404);
    const [user] = db.users.splice(index, 1);
    db.memberships = db.memberships.filter((membership) => membership.userId !== user.id);
    db.businesses = db.businesses.filter((business) => business.ownerId !== user.id);
    persist(db);
  },

  async adminBusinessesCreate(token, input) {
    requireAdmin(token);
    const db = getDb();
    const business: MockBusiness = {
      id: newId('biz'),
      ownerId: '',
      name: input.name,
      slug: uniqueSlug(db, input.name),
      category: input.category,
      description: input.description ?? null,
      logoUrl: null,
      address: input.address ?? null,
      phone: input.phone ?? null,
      currency: input.currency ?? 'SAR',
      pointsPerCurrency: input.pointsPerCurrency ?? 1,
      visitTarget: 0,
      visitReward: null,
      wheelEnabled: false,
      wheelCost: 0,
      active: input.active ?? true,
      createdAt: now(),
    };
    db.businesses.push(business);
    persist(db);
    return { business: businessView(business) };
  },

  async adminBusinessesUpdate(token, businessId, input) {
    requireAdmin(token);
    const db = getDb();
    const business = db.businesses.find((entry) => entry.id === businessId);
    if (!business) fail('Business not found', 'BUSINESS_NOT_FOUND', 404);
    if (input.name !== undefined && input.name !== business.name) {
      business.name = input.name;
      business.slug = uniqueSlug(db, input.name);
    }
    if (input.category !== undefined) business.category = input.category;
    if (input.active !== undefined) business.active = input.active;
    if (input.description !== undefined) business.description = input.description;
    if (input.address !== undefined) business.address = input.address;
    if (input.phone !== undefined) business.phone = input.phone;
    if (input.currency !== undefined) business.currency = input.currency;
    if (input.pointsPerCurrency !== undefined) business.pointsPerCurrency = input.pointsPerCurrency;
    if (input.visitTarget !== undefined) business.visitTarget = input.visitTarget;
    if (input.visitReward !== undefined) business.visitReward = input.visitReward;
    if (input.wheelEnabled !== undefined) business.wheelEnabled = input.wheelEnabled;
    if (input.wheelCost !== undefined) business.wheelCost = input.wheelCost;
    persist(db);
    return { business: businessView(business) };
  },

  async adminBusinessesToggle(token, businessId, active) {
    requireAdmin(token);
    const db = getDb();
    const business = db.businesses.find((entry) => entry.id === businessId);
    if (!business) fail('Business not found', 'BUSINESS_NOT_FOUND', 404);
    business.active = active;
    persist(db);
    return { business: businessView(business) };
  },

  async adminBusinessesDelete(token, businessId) {
    requireAdmin(token);
    const db = getDb();
    const index = db.businesses.findIndex((entry) => entry.id === businessId);
    if (index === -1) fail('Business not found', 'BUSINESS_NOT_FOUND', 404);
    db.businesses.splice(index, 1);
    db.rewards = db.rewards.filter((reward) => reward.businessId !== businessId);
    db.memberships = db.memberships.filter((membership) => membership.businessId !== businessId);
    persist(db);
  },

  async adminRewardsCreate(token, input) {
    requireAdmin(token);
    const db = getDb();
    if (!db.businesses.some((business) => business.id === input.businessId)) {
      fail('Business not found', 'BUSINESS_NOT_FOUND', 404);
    }
    const reward: MockReward = {
      id: newId('rew'),
      businessId: input.businessId,
      title: input.title,
      description: input.description ?? null,
      pointsCost: input.pointsCost,
      stock: input.stock ?? null,
      active: input.active ?? true,
      createdAt: now(),
    };
    db.rewards.push(reward);
    persist(db);
    return { reward: rewardView(reward) };
  },

  async adminRewardsUpdate(token, rewardId, input) {
    requireAdmin(token);
    const db = getDb();
    const reward = db.rewards.find((entry) => entry.id === rewardId);
    if (!reward) fail('Reward not found', 'REWARD_NOT_FOUND', 404);
    if (input.title !== undefined) reward.title = input.title;
    if (input.description !== undefined) reward.description = input.description;
    if (input.pointsCost !== undefined) reward.pointsCost = input.pointsCost;
    if (input.stock !== undefined) reward.stock = input.stock;
    if (input.active !== undefined) reward.active = input.active;
    if (input.businessId !== undefined) reward.businessId = input.businessId;
    persist(db);
    return { reward: rewardView(reward) };
  },

  async adminRewardsToggle(token, rewardId, active) {
    requireAdmin(token);
    const db = getDb();
    const reward = db.rewards.find((entry) => entry.id === rewardId);
    if (!reward) fail('Reward not found', 'REWARD_NOT_FOUND', 404);
    reward.active = active;
    persist(db);
    return { reward: rewardView(reward) };
  },

  async adminRewardsDelete(token, rewardId) {
    requireAdmin(token);
    const db = getDb();
    const index = db.rewards.findIndex((entry) => entry.id === rewardId);
    if (index === -1) fail('Reward not found', 'REWARD_NOT_FOUND', 404);
    db.rewards.splice(index, 1);
    persist(db);
  },

  resetMock() {
    cache = null;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
    }
  },
};

function filterBusinesses(
  db: MockDb,
  params: { search?: string; category?: string } | undefined,
  joined?: Set<string>,
): BusinessListResponse {
  const term = (params?.search ?? '').trim().toLowerCase();
  const category = (params?.category ?? '').trim();

  const items = db.businesses
    .filter((business) => {
      if (category && category !== 'All' && business.category !== category) return false;
      if (!term) return true;
      return (
        business.name.toLowerCase().includes(term) ||
        business.category.toLowerCase().includes(term) ||
        (business.description ?? '').toLowerCase().includes(term) ||
        (business.address ?? '').toLowerCase().includes(term)
      );
    })
    .map((business) => ({
      ...businessView(business),
      joined: joined ? joined.has(business.id) : undefined,
    }));

  const categories = Array.from(new Set(db.businesses.map((business) => business.category))).sort();
  return { items, categories };
}

function applyEarn(
  db: MockDb,
  membership: MockMembership,
  points: number,
  note: string | undefined,
  performedById: string,
): EarnResponse {
  membership.points += points;
  membership.lifetimePoints += points;
  membership.lastActivityAt = now();

  const transaction: MockTransaction = {
    id: newId('txn'),
    membershipId: membership.id,
    businessId: membership.businessId,
    rewardId: null,
    performedById,
    type: 'EARN',
    points,
    balanceAfter: membership.points,
    note: note ?? null,
    createdAt: now(),
  };

  db.transactions.push(transaction);
  persist(db);
  return { transaction: transactionView(transaction), membership: membershipView(membership) };
}

function redeemIntoDb(
  db: MockDb,
  membership: MockMembership,
  rewardId: string,
  autoFulfill: boolean,
): RedeemResponse {
  const reward = db.rewards.find(
    (entry) => entry.id === rewardId && entry.businessId === membership.businessId && entry.active,
  );
  if (!reward) fail('Reward not found', 'REWARD_NOT_FOUND', 404);
  if (reward.stock !== null && reward.stock <= 0) fail('This reward is out of stock', 'OUT_OF_STOCK', 409);
  if (membership.points < reward.pointsCost) {
    fail('This member does not have enough points', 'INSUFFICIENT_POINTS', 409);
  }

  membership.points -= reward.pointsCost;
  membership.lastActivityAt = now();
  if (reward.stock !== null) reward.stock -= 1;

  const transaction: MockTransaction = {
    id: newId('txn'),
    membershipId: membership.id,
    businessId: membership.businessId,
    rewardId: reward.id,
    performedById: null,
    type: 'REDEEM',
    points: -reward.pointsCost,
    balanceAfter: membership.points,
    note: `Redeemed ${reward.title}`,
    createdAt: now(),
  };
  db.transactions.push(transaction);

  const redemption: MockRedemption = {
    id: newId('red'),
    membershipId: membership.id,
    businessId: membership.businessId,
    rewardId: reward.id,
    status: autoFulfill ? 'FULFILLED' : 'PENDING',
    pointsSpent: reward.pointsCost,
    createdAt: now(),
    fulfilledAt: autoFulfill ? now() : null,
  };
  db.redemptions.push(redemption);
  persist(db);

  return {
    transaction: transactionView(transaction),
    redemption: redemptionView(redemption),
  };
}

function redeemPrizeIntoDb(
  db: MockDb,
  membership: MockMembership,
  reward: MockReward,
): MockRedemption {
  if (reward.stock !== null && reward.stock > 0) reward.stock -= 1;

  const redemption: MockRedemption = {
    id: newId('red'),
    membershipId: membership.id,
    businessId: membership.businessId,
    rewardId: reward.id,
    status: 'FULFILLED',
    pointsSpent: 0,
    createdAt: now(),
    fulfilledAt: now(),
  };
  db.redemptions.push(redemption);
  return redemption;
}
