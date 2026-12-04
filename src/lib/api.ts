import { DataError } from './data-error';
import type { DataClient } from './client-types';
import type {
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
  AdminOverviewResponse,
  AdminUsersResponse,
  AdminBusinessesResponse,
  AdminBusinessResponse,
  AdminRewardsResponse,
} from './types';

const BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/+$/, '');

async function request<T>(path: string, options: RequestInit & { token?: string | null } = {}): Promise<T> {
  const { token, headers, ...rest } = options;
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...rest,
      cache: 'no-store',
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
  } catch {
    throw new DataError(
      `Cannot reach the Khamsa API at ${BASE}. Start khamsaBE or switch to demo mode.`,
      'NETWORK_ERROR',
      0,
    );
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const error = (payload as { error?: { message?: string; code?: string } } | null)?.error;
    throw new DataError(
      error?.message ?? 'The request failed',
      error?.code ?? 'REQUEST_FAILED',
      response.status,
    );
  }

  return payload as T;
}

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const result = search.toString();
  return result ? `?${result}` : '';
}

export const apiClient: DataClient = {
  mode: 'api',

  requestOtp(phone) {
    return request<OtpRequestResponse>('/auth/request-otp', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
  },

  verifyOtp(phone, code) {
    return request<AuthResponse>('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ phone, code }),
    });
  },

  me(token) {
    return request<MeResponse>('/auth/me', { token });
  },

  updateMe(token, input) {
    return request<{ user: User }>('/auth/me', {
      method: 'PATCH',
      token,
      body: JSON.stringify(input),
    });
  },

  home(token) {
    return request<HomeResponse>('/client/home', { token });
  },

  discover(token, params) {
    return request<BusinessListResponse>(
      `/client/businesses${query({ search: params?.search, category: params?.category })}`,
      { token },
    );
  },

  publicBusinesses(params) {
    return request<BusinessListResponse>(
      `/public/businesses${query({ search: params?.search, category: params?.category })}`,
    );
  },

  publicBusiness(slug) {
    return request<BusinessDetailResponse>(`/public/businesses/${encodeURIComponent(slug)}`);
  },

  publicStats() {
    return request<PublicStats>('/public/stats');
  },

  businessDetail(token, slug) {
    return request<BusinessDetailResponse>(`/client/businesses/${encodeURIComponent(slug)}`, {
      token,
    });
  },

  join(token, businessId) {
    return request<{ membership: Membership }>(`/client/businesses/${businessId}/join`, {
      method: 'POST',
      token,
    });
  },

  memberships(token) {
    return request<ListResponse<Membership>>('/client/memberships', { token });
  },

  membership(token, membershipId) {
    return request<MembershipDetailResponse>(`/client/memberships/${membershipId}`, { token });
  },

  recordVisit(token, businessId, qrToken) {
    return request<RecordVisitResponse>(`/client/businesses/${encodeURIComponent(businessId)}/visits`, {
      method: 'POST',
      token,
      body: JSON.stringify({ qrToken }),
    });
  },

  redeem(token, membershipId, rewardId) {
    return request<RedeemResponse>(`/client/memberships/${membershipId}/redeem`, {
      method: 'POST',
      token,
      body: JSON.stringify({ rewardId }),
    });
  },

  claimStamp(token, membershipId) {
    return request<StampClaimResponse>(`/client/memberships/${membershipId}/stamps/claim`, {
      method: 'POST',
      token,
    });
  },

  spin(token, membershipId) {
    return request<WheelSpinResponse>(`/client/memberships/${membershipId}/wheel/spin`, {
      method: 'POST',
      token,
    });
  },

  activity(token, take = 30) {
    return request<ListResponse<Transaction>>(`/client/activity${query({ take })}`, { token });
  },

  providerBusiness(token) {
    return request<{ business: Business }>('/provider/business', { token });
  },

  visitQr(token) {
    return request<VisitQrResponse>('/provider/visit-qr', { token });
  },

  refreshVisitQr(token) {
    return request<VisitQrResponse>('/provider/visit-qr/refresh', { method: 'POST', token });
  },

  createBusiness(token, input: CreateBusinessInput) {
    return request<{ business: Business }>('/provider/business', {
      method: 'POST',
      token,
      body: JSON.stringify(input),
    });
  },

  updateBusiness(token, input) {
    return request<{ business: Business }>('/provider/business', {
      method: 'PATCH',
      token,
      body: JSON.stringify(input),
    });
  },

  dashboard(token) {
    return request<ProviderDashboardResponse>('/provider/dashboard', { token });
  },

  scan(token, input) {
    return request<{ membership: Membership }>('/provider/scan', {
      method: 'POST',
      token,
      body: JSON.stringify(input),
    });
  },

  customers(token, search) {
    return request<ListResponse<Membership>>(`/provider/customers${query({ search })}`, { token });
  },

  customer(token, membershipId) {
    return request<MembershipDetailResponse>(`/provider/customers/${membershipId}`, { token });
  },

  earn(token, input) {
    return request<EarnResponse>('/provider/transactions/earn', {
      method: 'POST',
      token,
      body: JSON.stringify(input),
    });
  },

  adjust(token, input) {
    return request<EarnResponse>('/provider/transactions/adjust', {
      method: 'POST',
      token,
      body: JSON.stringify(input),
    });
  },

  transactions(token, take = 50) {
    return request<ListResponse<Transaction>>(`/provider/transactions${query({ take })}`, { token });
  },

  rewards(token) {
    return request<ListResponse<Reward>>('/provider/rewards', { token });
  },

  createReward(token, input: RewardInput) {
    return request<{ reward: Reward }>('/provider/rewards', {
      method: 'POST',
      token,
      body: JSON.stringify(input),
    });
  },

  updateReward(token, rewardId, input) {
    return request<{ reward: Reward }>(`/provider/rewards/${rewardId}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify(input),
    });
  },

  archiveReward(token, rewardId) {
    return request<{ reward: Reward }>(`/provider/rewards/${rewardId}`, {
      method: 'DELETE',
      token,
    });
  },

  redemptions(token, status: 'ALL' | RedemptionStatus = 'ALL') {
    return request<ListResponse<Redemption>>(`/provider/redemptions${query({ status })}`, {
      token,
    });
  },

  fulfill(token, redemptionId) {
    return request<{ redemption: Redemption }>(`/provider/redemptions/${redemptionId}/fulfill`, {
      method: 'POST',
      token,
    });
  },

  providerRedeem(token, membershipId, rewardId) {
    return request<ProviderRedeemResponse>(`/provider/memberships/${membershipId}/redeem`, {
      method: 'POST',
      token,
      body: JSON.stringify({ rewardId }),
    });
  },

  wheelPrizes(token) {
    return request<ProviderWheelPrizesResponse>('/provider/wheel/prizes', { token });
  },

  createWheelPrize(token, input: WheelPrizeInput) {
    return request<{ prize: WheelPrize }>('/provider/wheel/prizes', {
      method: 'POST',
      token,
      body: JSON.stringify(input),
    });
  },

  updateWheelPrize(token, prizeId, input) {
    return request<{ prize: WheelPrize }>(`/provider/wheel/prizes/${prizeId}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify(input),
    });
  },

  deleteWheelPrize(token, prizeId) {
    return request<void>(`/provider/wheel/prizes/${prizeId}`, {
      method: 'DELETE',
      token,
    });
  },

  stampClaims(token, status: 'ALL' | RedemptionStatus = 'ALL') {
    return request<ProviderStampClaimsResponse>(`/provider/stamp-claims${query({ status })}`, {
      token,
    });
  },

  fulfillStampClaim(token, claimId) {
    return request<{ claim: StampClaim }>(`/provider/stamp-claims/${claimId}/fulfill`, {
      method: 'POST',
      token,
    });
  },

  // Admin routes — protected, require ADMIN role
  adminOverview(token) {
    return request<AdminOverviewResponse>('/admin/overview', { token });
  },

  adminUsers(token, search) {
    return request<AdminUsersResponse>(
      `/admin/users${search ? `?search=${search}` : ''}`,
      { token }
    );
  },

  adminBusinesses(token, search) {
    return request<AdminBusinessesResponse>(
      `/admin/businesses${search ? `?search=${search}` : ''}`,
      { token }
    );
  },

  adminBusiness(token, businessId) {
    return request<AdminBusinessResponse>(`/admin/businesses/${businessId}`, { token });
  },

  adminRewards(token, businessId) {
    return request<AdminRewardsResponse>(`/admin/rewards${query({ businessId })}`, { token });
  },

  adminUsersCreate(token, input) {
    return request<{ user: User }>('/admin/users', {
      method: 'POST',
      token,
      body: JSON.stringify(input),
    });
  },

  adminUsersUpdate(token, userId, input) {
    return request<{ user: User }>(`/admin/users/${userId}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify(input),
    });
  },

  adminUsersDelete(token, userId) {
    return request<void>(`/admin/users/${userId}`, {
      method: 'DELETE',
      token,
    });
  },

  adminBusinessesCreate(token, input) {
    return request<{ business: Business }>('/admin/businesses', {
      method: 'POST',
      token,
      body: JSON.stringify(input),
    });
  },

  adminBusinessesUpdate(token, businessId, input) {
    return request<{ business: Business }>(`/admin/businesses/${businessId}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify(input),
    });
  },

  adminBusinessesToggle(token, businessId, active) {
    return request<{ business: Business }>(`/admin/businesses/${businessId}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ active }),
    });
  },

  adminBusinessesDelete(token, businessId) {
    return request<void>(`/admin/businesses/${businessId}`, {
      method: 'DELETE',
      token,
    });
  },

  adminRewardsCreate(token, input) {
    return request<{ reward: Reward }>('/admin/rewards', {
      method: 'POST',
      token,
      body: JSON.stringify(input),
    });
  },

  adminRewardsUpdate(token, rewardId, input) {
    return request<{ reward: Reward }>(`/admin/rewards/${rewardId}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify(input),
    });
  },

  adminRewardsToggle(token, rewardId, active) {
    return request<{ reward: Reward }>(`/admin/rewards/${rewardId}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ active }),
    });
  },

  adminRewardsDelete(token, rewardId) {
    return request<void>(`/admin/rewards/${rewardId}`, {
      method: 'DELETE',
      token,
    });
  },
};
