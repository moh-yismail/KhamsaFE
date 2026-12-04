import type {
  AdminBusinessInput,
  AdminBusinessResponse,
  AdminBusinessesResponse,
  AdminOverviewResponse,
  AdminRewardInput,
  AdminRewardsResponse,
  AdminUserInput,
  AdminUsersResponse,
  AuthResponse,
  Business,
  BusinessDetailResponse,
  BusinessListResponse,
  CreateBusinessInput,
  EarnResponse,
  HomeResponse,
  ListResponse,
  MeResponse,
  Membership,
  MembershipDetailResponse,
  OtpRequestResponse,
  ProviderDashboardResponse,
  ProviderRedeemResponse,
  ProviderStampClaimsResponse,
  ProviderWheelPrizesResponse,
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
  User,
  VisitQrResponse,
  WheelPrize,
  WheelPrizeInput,
  WheelSpinResponse,
} from './types';

export interface DataClient {
  mode: 'api' | 'mock';

  requestOtp(phone: string): Promise<OtpRequestResponse>;
  verifyOtp(phone: string, code: string): Promise<AuthResponse>;
  me(token: string): Promise<MeResponse>;
  updateMe(
    token: string,
    input: { name?: string | null; email?: string | null; avatarUrl?: string | null },
  ): Promise<{ user: User }>;

  home(token: string): Promise<HomeResponse>;
  discover(
    token: string,
    params?: { search?: string; category?: string },
  ): Promise<BusinessListResponse>;
  publicBusinesses(params?: { search?: string; category?: string }): Promise<BusinessListResponse>;
  publicBusiness(slug: string): Promise<BusinessDetailResponse>;
  publicStats(): Promise<PublicStats>;
  businessDetail(token: string, slug: string): Promise<BusinessDetailResponse>;
  join(token: string, businessId: string): Promise<{ membership: Membership }>;
  memberships(token: string): Promise<ListResponse<Membership>>;
  membership(token: string, membershipId: string): Promise<MembershipDetailResponse>;
  recordVisit(token: string, businessId: string, qrToken: string): Promise<RecordVisitResponse>;
  redeem(token: string, membershipId: string, rewardId: string): Promise<RedeemResponse>;
  claimStamp(token: string, membershipId: string): Promise<StampClaimResponse>;
  spin(token: string, membershipId: string): Promise<WheelSpinResponse>;
  activity(token: string, take?: number): Promise<ListResponse<Transaction>>;

  providerBusiness(token: string): Promise<{ business: Business }>;
  visitQr(token: string): Promise<VisitQrResponse>;
  refreshVisitQr(token: string): Promise<VisitQrResponse>;
  createBusiness(token: string, input: CreateBusinessInput): Promise<{ business: Business }>;
  updateBusiness(
    token: string,
    input: Partial<CreateBusinessInput>,
  ): Promise<{ business: Business }>;
  dashboard(token: string): Promise<ProviderDashboardResponse>;
  scan(token: string, input: { code: string }): Promise<{ membership: Membership }>;
  customers(token: string, search?: string): Promise<ListResponse<Membership>>;
  customer(token: string, membershipId: string): Promise<MembershipDetailResponse>;
  earn(
    token: string,
    input: { membershipId: string; points?: number; amount?: number; note?: string },
  ): Promise<EarnResponse>;
  adjust(
    token: string,
    input: { membershipId: string; points: number; note: string },
  ): Promise<EarnResponse>;
  transactions(token: string, take?: number): Promise<ListResponse<Transaction>>;
  rewards(token: string): Promise<ListResponse<Reward>>;
  createReward(token: string, input: RewardInput): Promise<{ reward: Reward }>;
  updateReward(token: string, rewardId: string, input: Partial<RewardInput>): Promise<{ reward: Reward }>;
  archiveReward(token: string, rewardId: string): Promise<{ reward: Reward }>;
  redemptions(
    token: string,
    status?: 'ALL' | RedemptionStatus,
  ): Promise<ListResponse<Redemption>>;
  fulfill(token: string, redemptionId: string): Promise<{ redemption: Redemption }>;
  providerRedeem(
    token: string,
    membershipId: string,
    rewardId: string,
  ): Promise<ProviderRedeemResponse>;
  wheelPrizes(token: string): Promise<ProviderWheelPrizesResponse>;
  createWheelPrize(token: string, input: WheelPrizeInput): Promise<{ prize: WheelPrize }>;
  updateWheelPrize(
    token: string,
    prizeId: string,
    input: Partial<WheelPrizeInput>,
  ): Promise<{ prize: WheelPrize }>;
  deleteWheelPrize(token: string, prizeId: string): Promise<void>;
  stampClaims(
    token: string,
    status?: 'ALL' | RedemptionStatus,
  ): Promise<ProviderStampClaimsResponse>;
  fulfillStampClaim(token: string, claimId: string): Promise<{ claim: StampClaim }>;
  resetMock?(): void;

  adminOverview(token: string): Promise<AdminOverviewResponse>;
  adminUsers(token: string, search?: string): Promise<AdminUsersResponse>;
  adminBusinesses(token: string, search?: string): Promise<AdminBusinessesResponse>;
  adminBusiness(token: string, businessId: string): Promise<AdminBusinessResponse>;
  adminRewards(token: string, businessId?: string): Promise<AdminRewardsResponse>;

  adminUsersCreate(token: string, input: AdminUserInput): Promise<{ user: User }>;
  adminUsersUpdate(
    token: string,
    userId: string,
    input: Partial<AdminUserInput>,
  ): Promise<{ user: User }>;
  adminUsersDelete(token: string, userId: string): Promise<void>;

  adminBusinessesCreate(
    token: string,
    input: AdminBusinessInput,
  ): Promise<{ business: Business }>;
  adminBusinessesUpdate(
    token: string,
    businessId: string,
    input: Partial<AdminBusinessInput>,
  ): Promise<{ business: Business }>;
  adminBusinessesToggle(
    token: string,
    businessId: string,
    active: boolean,
  ): Promise<{ business: Business }>;
  adminBusinessesDelete(token: string, businessId: string): Promise<void>;

  adminRewardsCreate(token: string, input: AdminRewardInput): Promise<{ reward: Reward }>;
  adminRewardsUpdate(
    token: string,
    rewardId: string,
    input: Partial<AdminRewardInput>,
  ): Promise<{ reward: Reward }>;
  adminRewardsToggle(token: string, rewardId: string, active: boolean): Promise<{ reward: Reward }>;
  adminRewardsDelete(token: string, rewardId: string): Promise<void>;
}
