export type UserRole = 'CLIENT' | 'PROVIDER' | 'ADMIN';
export type TransactionType = 'EARN' | 'REDEEM' | 'ADJUST' | 'WHEEL';
export type RedemptionStatus = 'PENDING' | 'FULFILLED' | 'CANCELLED';

export interface User {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  roles: UserRole[];
  createdAt: string;
}

export interface Member {
  id: string;
  name: string | null;
  phone: string;
  avatarUrl: string | null;
}

export interface Business {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  address: string | null;
  phone: string | null;
  currency: string;
  pointsPerCurrency: number;
  visitTarget: number;
  visitReward: string | null;
  wheelEnabled: boolean;
  wheelCost: number;
  active: boolean;
  memberCount?: number;
  rewardCount?: number;
  joined?: boolean;
  createdAt: string;
}

export interface Reward {
  id: string;
  businessId: string;
  title: string;
  description: string | null;
  pointsCost: number;
  stock: number | null;
  active: boolean;
  redemptionCount?: number;
  createdAt: string;
}

export interface Membership {
  id: string;
  memberCode: string;
  points: number;
  lifetimePoints: number;
  visits: number;
  visitsRedeemed: number;
  stampTarget: number;
  stampProgress: number;
  stampsAvailable: number;
  joinedAt: string;
  lastActivityAt: string;
  business: Business;
  member: Member | null;
  rewardsAvailable: number;
  nextReward: Reward | null;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  points: number;
  balanceAfter: number;
  note: string | null;
  createdAt: string;
  business: Business | null;
  reward: Reward | null;
  member: Member | null;
  membershipId: string;
}

export interface Redemption {
  id: string;
  status: RedemptionStatus;
  pointsSpent: number;
  createdAt: string;
  fulfilledAt: string | null;
  membershipId: string;
  reward: Reward | null;
  business: Business | null;
  member: Member | null;
}

export interface WheelPrize {
  id: string;
  businessId: string;
  label: string;
  points: number;
  rewardId: string | null;
  reward: Reward | null;
  weight: number;
  active: boolean;
  createdAt: string;
}

export interface WheelSpin {
  id: string;
  businessId: string;
  membershipId: string;
  prizeId: string;
  label: string;
  points: number;
  rewardId: string | null;
  createdAt: string;
}

export interface StampClaim {
  id: string;
  businessId: string;
  membershipId: string;
  status: RedemptionStatus;
  createdAt: string;
  fulfilledAt: string | null;
  business: Business | null;
  member: Member | null;
}

export interface AuthResponse {
  token: string;
  user: User;
  businesses: Business[];
}

export interface MeResponse {
  user: User;
  businesses: Business[];
}

export interface OtpRequestResponse {
  ok: boolean;
  phone: string;
  expiresAt: string;
  devCode?: string;
}

export interface HomeResponse {
  user: User;
  memberships: Membership[];
  businesses: Business[];
  activity: Transaction[];
  pendingRedemptions: Redemption[];
  stats: {
    businesses: number;
    points: number;
    lifetimePoints: number;
    rewardsAvailable: number;
  };
}

export interface BusinessListResponse {
  items: Business[];
  categories: string[];
}

export interface BusinessDetailResponse {
  business: Business;
  rewards: Reward[];
  membership: Membership | null;
}

export interface MembershipDetailResponse {
  membership: Membership;
  rewards: Reward[];
  transactions: Transaction[];
  redemptions: Redemption[];
  wheelPrizes: WheelPrize[];
  wheelSpins: WheelSpin[];
  stampClaims: StampClaim[];
}

export interface VisitQrResponse {
  businessId: string;
  qrToken: string;
}

export interface RecordVisitResponse {
  membership: Membership;
  claim: StampClaim | null;
  visitIncrement: number;
}

export interface RedeemResponse {
  redemption: Redemption;
  transaction: Transaction;
}

export interface ProviderRedeemResponse extends RedeemResponse {
  membership: Membership;
}

export interface EarnResponse {
  transaction: Transaction;
  membership: Membership;
}

export interface ListResponse<T> {
  items: T[];
}

export interface ProviderDashboardResponse {
  business: Business;
  stats: {
    members: number;
    pointsIssued: number;
    outstandingPoints: number;
    lifetimePoints: number;
    redemptions: number;
    pendingRedemptions: number;
    activeRewards: number;
  };
  recentTransactions: Transaction[];
  pendingRedemptions: Redemption[];
  pendingStampClaims: StampClaim[];
  topMembers: Membership[];
}

export interface PublicStats {
  businesses: number;
  members: number;
  rewards: number;
}

export interface CreateBusinessInput {
  name: string;
  category: string;
  description?: string | null;
  address?: string | null;
  phone?: string | null;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  currency?: string;
  pointsPerCurrency?: number;
  visitTarget?: number;
  visitReward?: string | null;
  wheelEnabled?: boolean;
  wheelCost?: number;
}

export interface WheelPrizeInput {
  label: string;
  points?: number;
  rewardId?: string | null;
  weight?: number;
  active?: boolean;
}

export interface WheelSpinResponse {
  prize: WheelPrize;
  spin: WheelSpin;
  transaction: Transaction;
  redemption: Redemption | null;
  membership: Membership;
}

export interface StampClaimResponse {
  claim: StampClaim;
}

export type ProviderWheelPrizesResponse = ListResponse<WheelPrize>;
export type ProviderStampClaimsResponse = ListResponse<StampClaim>;

export interface RewardInput {
  title: string;
  description?: string | null;
  pointsCost: number;
  stock?: number | null;
  active?: boolean;
}

/* -------------------------------------------------------------------------- */
/*  Admin                                                                     */
/* -------------------------------------------------------------------------- */

export interface AdminUser extends User {
  membershipCount: number;
  businessCount: number;
}

export interface AdminBusiness extends Business {
  owner: User | null;
}

export interface AdminOverviewStats {
  businesses: number;
  activeBusinesses: number;
  suspendedBusinesses: number;
  users: number;
  providers: number;
  admins: number;
  memberships: number;
  activeRewards: number;
  pointsIssued: number;
  outstandingPoints: number;
  lifetimePoints: number;
  redemptions: number;
  pendingRedemptions: number;
}

export interface AdminOverviewResponse {
  stats: AdminOverviewStats;
  recentBusinesses: AdminBusiness[];
  recentUsers: AdminUser[];
}

export type AdminUsersResponse = ListResponse<AdminUser>;
export type AdminBusinessesResponse = ListResponse<AdminBusiness>;
export type AdminRewardsResponse = ListResponse<Reward>;

export interface AdminBusinessResponse {
  business: AdminBusiness;
  stats: {
    members: number;
    rewards: number;
    pointsIssued: number;
    outstandingPoints: number;
    lifetimePoints: number;
    pendingRedemptions: number;
  };
  recentTransactions: Transaction[];
  topMembers: Membership[];
}

export interface AdminUserInput {
  phone: string;
  name?: string | null;
  roles?: UserRole[];
}

export interface AdminBusinessInput {
  name: string;
  category: string;
  active?: boolean;
  description?: string | null;
  address?: string | null;
  phone?: string | null;
  currency?: string;
  pointsPerCurrency?: number;
  visitTarget?: number;
  visitReward?: string | null;
  wheelEnabled?: boolean;
  wheelCost?: number;
}

export interface AdminRewardInput extends RewardInput {
  businessId: string;
}
