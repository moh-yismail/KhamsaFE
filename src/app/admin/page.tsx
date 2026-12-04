'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Coins,
  Edit,
  EyeOff,
  Gift,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { Brand } from '@/components/Brand';
import {
  Alert,
  Badge,
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FullScreenLoader,
  Input,
  Select,
  SelectItem,
  Skeleton,
  StatCard,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsTrigger,
  toast,
} from '@/components/ui';
import { useSession } from '@/lib/session';
import { client } from '@/lib/client';
import { errorMessage } from '@/lib/data-error';
import { formatNumber } from '@/lib/format';
import type {
  AdminBusiness,
  AdminOverviewResponse,
  AdminUser,
  Reward,
  UserRole,
} from '@/lib/types';

type PageKey = 'overview' | 'users' | 'businesses' | 'rewards' | 'loyalty';
type Section = PageKey;

interface UserFormValues {
  name: string;
  phone: string;
  roles: UserRole[];
}

interface BusinessFormValues {
  name: string;
  category: string;
  phone: string;
  pointsPerCurrency: string;
  active: boolean;
}

interface RewardFormValues {
  title: string;
  businessId: string;
  pointsCost: string;
  stock: string;
  active: boolean;
}

type Editor =
  | { type: 'user'; mode: 'create' | 'edit'; id: string | null; values: UserFormValues }
  | { type: 'business'; mode: 'create' | 'edit'; id: string | null; values: BusinessFormValues }
  | { type: 'reward'; mode: 'create' | 'edit'; id: string | null; values: RewardFormValues };

const tabs: Array<{ key: PageKey; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'users', label: 'Users' },
  { key: 'businesses', label: 'Businesses' },
  { key: 'rewards', label: 'Rewards' },
  { key: 'loyalty', label: 'Loyalty' },
];

const roleOptions: UserRole[] = ['CLIENT', 'PROVIDER', 'ADMIN'];

const roleTone: Record<UserRole, 'neutral' | 'green' | 'gold'> = {
  CLIENT: 'neutral',
  PROVIDER: 'green',
  ADMIN: 'gold',
};

export default function AdminPage() {
  const router = useRouter();
  const { user, token, loading, signOut } = useSession();
  const isAdmin = Boolean(user?.roles?.includes('ADMIN'));

  const [page, setPage] = useState<PageKey>('overview');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [businesses, setBusinesses] = useState<AdminBusiness[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [sectionErrors, setSectionErrors] = useState<Partial<Record<Section, string>>>({});
  const [loadingData, setLoadingData] = useState(true);
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    if (!token) return;
    setLoadingData(true);

    const [overviewResult, usersResult, businessesResult, rewardsResult] = await Promise.allSettled([
      client.adminOverview(token),
      client.adminUsers(token),
      client.adminBusinesses(token),
      client.adminRewards(token),
    ]);

    if (overviewResult.status === 'fulfilled') setOverview(overviewResult.value);
    if (usersResult.status === 'fulfilled') setUsers(usersResult.value.items);
    if (businessesResult.status === 'fulfilled') setBusinesses(businessesResult.value.items);
    if (rewardsResult.status === 'fulfilled') setRewards(rewardsResult.value.items);

    const errors: Partial<Record<Section, string>> = {};
    if (overviewResult.status === 'rejected') errors.overview = errorMessage(overviewResult.reason);
    if (usersResult.status === 'rejected') errors.users = errorMessage(usersResult.reason);
    if (businessesResult.status === 'rejected') errors.businesses = errorMessage(businessesResult.reason);
    if (rewardsResult.status === 'rejected') errors.rewards = errorMessage(rewardsResult.reason);
    setSectionErrors(errors);
    setLoadingData(false);
  }, [token]);

  useEffect(() => {
    if (loading) return;
    if (!isAdmin) router.replace('/');
  }, [loading, isAdmin, router]);

  useEffect(() => {
    if (isAdmin && token) void loadAll();
  }, [isAdmin, token, loadAll]);

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return users;
    return users.filter(
      (entry) =>
        (entry.name ?? '').toLowerCase().includes(term) ||
        entry.phone.includes(term) ||
        (entry.email ?? '').toLowerCase().includes(term),
    );
  }, [users, search]);

  const filteredBusinesses = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return businesses;
    return businesses.filter(
      (entry) =>
        entry.name.toLowerCase().includes(term) ||
        entry.category.toLowerCase().includes(term) ||
        (entry.owner?.name ?? '').toLowerCase().includes(term) ||
        (entry.owner?.phone ?? '').includes(term),
    );
  }, [businesses, search]);

  const businessNames = useMemo(
    () => new Map(businesses.map((entry) => [entry.id, entry.name])),
    [businesses],
  );

  const closeEditor = () => {
    setEditor(null);
    setFormError('');
  };

  const openCreate = (type: 'user' | 'business' | 'reward') => {
    setFormError('');
    if (type === 'user') {
      setEditor({
        type: 'user',
        mode: 'create',
        id: null,
        values: { name: '', phone: '', roles: ['CLIENT'] },
      });
    } else if (type === 'business') {
      setEditor({
        type: 'business',
        mode: 'create',
        id: null,
        values: {
          name: '',
          category: '',
          phone: '',
          pointsPerCurrency: '1',
          active: true,
        },
      });
    } else {
      setEditor({
        type: 'reward',
        mode: 'create',
        id: null,
        values: {
          title: '',
          businessId: businesses[0]?.id ?? '',
          pointsCost: '100',
          stock: '',
          active: true,
        },
      });
    }
  };

  const openEdit = (entry: AdminUser | AdminBusiness | Reward) => {
    setFormError('');
    if ('roles' in entry && Array.isArray(entry.roles)) {
      setEditor({
        type: 'user',
        mode: 'edit',
        id: entry.id,
        values: {
          name: entry.name ?? '',
          phone: entry.phone,
          roles: entry.roles,
        },
      });
      return;
    }

    if ('category' in entry) {
      setEditor({
        type: 'business',
        mode: 'edit',
        id: entry.id,
        values: {
          name: entry.name,
          category: entry.category,
          phone: entry.phone ?? '',
          pointsPerCurrency: String(entry.pointsPerCurrency),
          active: entry.active,
        },
      });
      return;
    }

    const reward = entry as Reward;
    setEditor({
      type: 'reward',
      mode: 'edit',
      id: reward.id,
      values: {
        title: reward.title,
        businessId: reward.businessId,
        pointsCost: String(reward.pointsCost),
        stock: reward.stock === null ? '' : String(reward.stock),
        active: reward.active,
      },
    });
  };

  const patchUser = (patch: Partial<UserFormValues>) => {
    setEditor((current) =>
      current && current.type === 'user'
        ? { ...current, values: { ...current.values, ...patch } }
        : current,
    );
  };

  const patchBusiness = (patch: Partial<BusinessFormValues>) => {
    setEditor((current) =>
      current && current.type === 'business'
        ? { ...current, values: { ...current.values, ...patch } }
        : current,
    );
  };

  const patchReward = (patch: Partial<RewardFormValues>) => {
    setEditor((current) =>
      current && current.type === 'reward'
        ? { ...current, values: { ...current.values, ...patch } }
        : current,
    );
  };

  const toggleRole = (role: UserRole) => {
    setEditor((current) => {
      if (!current || current.type !== 'user') return current;
      const hasRole = current.values.roles.includes(role);
      const roles = hasRole
        ? current.values.roles.filter((entry) => entry !== role)
        : [...current.values.roles, role];
      if (roles.length === 0) return current;
      return { ...current, values: { ...current.values, roles } };
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editor || !token) return;

    setSaving(true);
    setFormError('');

    try {
      if (editor.type === 'user') {
        const payload = {
          phone: editor.values.phone.trim(),
          name: editor.values.name.trim() || null,
          roles: editor.values.roles,
        };
        if (editor.mode === 'create') {
          await client.adminUsersCreate(token, payload);
        } else if (editor.id) {
          await client.adminUsersUpdate(token, editor.id, payload);
        }
      } else if (editor.type === 'business') {
        const payload = {
          name: editor.values.name.trim(),
          category: editor.values.category.trim(),
          phone: editor.values.phone.trim() || null,
          pointsPerCurrency: Number(editor.values.pointsPerCurrency) || 1,
          active: editor.values.active,
        };
        if (editor.mode === 'create') {
          await client.adminBusinessesCreate(token, payload);
        } else if (editor.id) {
          await client.adminBusinessesUpdate(token, editor.id, payload);
        }
      } else {
        const stock = editor.values.stock.trim();
        const payload = {
          title: editor.values.title.trim(),
          businessId: editor.values.businessId,
          pointsCost: Number(editor.values.pointsCost) || 0,
          stock: stock === '' ? null : Number(stock),
          active: editor.values.active,
        };
        if (editor.mode === 'create') {
          await client.adminRewardsCreate(token, payload);
        } else if (editor.id) {
          await client.adminRewardsUpdate(token, editor.id, payload);
        }
      }

      const label = editor.type.charAt(0).toUpperCase() + editor.type.slice(1);
      toast({ title: 'Saved', description: `${label} saved successfully`, tone: 'success' });
      closeEditor();
      await loadAll();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (
    type: 'user' | 'business' | 'reward',
    id: string,
    label: string,
  ) => {
    if (!token) return;
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;

    try {
      if (type === 'user') await client.adminUsersDelete(token, id);
      if (type === 'business') await client.adminBusinessesDelete(token, id);
      if (type === 'reward') await client.adminRewardsDelete(token, id);
      toast({ title: 'Deleted', description: `${label} was removed`, tone: 'success' });
      await loadAll();
    } catch (err) {
      toast({ title: 'Could not delete', description: errorMessage(err), tone: 'error' });
    }
  };

  const toggleBusiness = async (entry: AdminBusiness) => {
    if (!token) return;
    try {
      await client.adminBusinessesToggle(token, entry.id, !entry.active);
      await loadAll();
    } catch (err) {
      toast({ title: 'Could not update business', description: errorMessage(err), tone: 'error' });
    }
  };

  const toggleReward = async (entry: Reward) => {
    if (!token) return;
    try {
      await client.adminRewardsToggle(token, entry.id, !entry.active);
      await loadAll();
    } catch (err) {
      toast({ title: 'Could not update reward', description: errorMessage(err), tone: 'error' });
    }
  };

  if (loading) return <FullScreenLoader label="Checking your session" />;
  if (!isAdmin) return <FullScreenLoader label="Redirecting" />;

  const stats = overview?.stats;

  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8 md:py-10">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Brand />
            <Badge tone="gold">
              <ShieldCheck className="h-3.5 w-3.5" /> Admin
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-ink-muted sm:inline">
              {user?.name ?? user?.phone}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                signOut();
                router.replace('/');
              }}
            >
              <EyeOff className="h-4 w-4" /> Sign out
            </Button>
          </div>
        </header>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Tabs
            defaultValue="overview"
            value={page}
            onValueChange={(value) => {
              setPage(value as PageKey);
              setSearch('');
            }}
          >
            <TabsList>
              {tabs.map((tab) => (
                <TabsTrigger key={tab.key} value={tab.key}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <Button variant="secondary" size="sm" onClick={() => void loadAll()}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        </div>

        {page === 'overview' && (
          <section className="space-y-6">
            {sectionErrors.overview && <Alert tone="error">{sectionErrors.overview}</Alert>}

            {!stats && loadingData && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <Skeleton key={index} className="h-28" />
                ))}
              </div>
            )}

            {stats && (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <StatCard
                    label="Businesses"
                    value={formatNumber(stats.businesses)}
                    hint={`${stats.activeBusinesses} active · ${stats.suspendedBusinesses} suspended`}
                    icon={<Building2 className="h-4 w-4" />}
                  />
                  <StatCard
                    label="Users"
                    value={formatNumber(stats.users)}
                    hint={`${stats.providers} providers · ${stats.admins} admins`}
                    icon={<Users className="h-4 w-4" />}
                  />
                  <StatCard
                    label="Memberships"
                    value={formatNumber(stats.memberships)}
                    hint={`${stats.activeRewards} active rewards`}
                    icon={<Gift className="h-4 w-4" />}
                  />
                  <StatCard
                    label="Points issued"
                    value={formatNumber(stats.pointsIssued)}
                    hint={`${formatNumber(stats.outstandingPoints)} outstanding`}
                    icon={<Coins className="h-4 w-4" />}
                  />
                  <StatCard label="Lifetime points" value={formatNumber(stats.lifetimePoints)} />
                  <StatCard label="Redemptions" value={formatNumber(stats.redemptions)} />
                  <StatCard label="Pending redemptions" value={formatNumber(stats.pendingRedemptions)} />
                  <StatCard label="Active rewards" value={formatNumber(stats.activeRewards)} />
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <Card>
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-display text-lg text-ink">Newest users</h2>
                      <Button variant="ghost" size="sm" onClick={() => setPage('users')}>
                        View all
                      </Button>
                    </div>
                    <div className="mt-3 space-y-2">
                      {overview.recentUsers.length === 0 && (
                        <p className="text-sm text-ink-muted">No users yet.</p>
                      )}
                      {overview.recentUsers.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-line/60 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">
                              {entry.name ?? 'Unnamed user'}
                            </p>
                            <p className="truncate font-mono text-[0.72rem] text-ink-muted">
                              {entry.phone}
                            </p>
                          </div>
                          <div className="flex shrink-0 gap-1">
                            {entry.roles.map((role) => (
                              <Badge key={role} tone={roleTone[role]}>
                                {role}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card>
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-display text-lg text-ink">Newest businesses</h2>
                      <Button variant="ghost" size="sm" onClick={() => setPage('businesses')}>
                        View all
                      </Button>
                    </div>
                    <div className="mt-3 space-y-2">
                      {overview.recentBusinesses.length === 0 && (
                        <p className="text-sm text-ink-muted">No businesses yet.</p>
                      )}
                      {overview.recentBusinesses.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-line/60 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">{entry.name}</p>
                            <p className="truncate text-[0.72rem] text-ink-muted">
                              {entry.category} · {entry.owner?.name ?? 'No owner'}
                            </p>
                          </div>
                          <Badge tone={entry.active ? 'green' : 'red'}>
                            {entry.active ? 'Active' : 'Suspended'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </>
            )}
          </section>
        )}

        {page === 'users' && (
          <section className="space-y-4">
            {sectionErrors.users && <Alert tone="error">{sectionErrors.users}</Alert>}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <Input
                  className="pl-9"
                  placeholder="Search users"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <Button size="sm" onClick={() => openCreate('user')}>
                <Plus className="h-4 w-4" /> Add user
              </Button>
            </div>

            {loadingData && users.length === 0 ? (
              <Skeleton className="h-64" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableCell as="th">Name</TableCell>
                    <TableCell as="th">Phone</TableCell>
                    <TableCell as="th">Roles</TableCell>
                    <TableCell as="th">Memberships</TableCell>
                    <TableCell as="th">Businesses</TableCell>
                    <TableCell as="th" className="text-right">
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>{entry.name ?? '—'}</TableCell>
                      <TableCell className="font-mono text-[0.78rem]">{entry.phone}</TableCell>
                      <TableCell>
                        <span className="flex flex-wrap gap-1">
                          {entry.roles.map((role) => (
                            <Badge key={role} tone={roleTone[role]}>
                              {role}
                            </Badge>
                          ))}
                        </span>
                      </TableCell>
                      <TableCell>{entry.membershipCount}</TableCell>
                      <TableCell>{entry.businessCount}</TableCell>
                      <TableCell className="text-right">
                        <span className="inline-flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${entry.name ?? entry.phone}`}
                            onClick={() => openEdit(entry)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${entry.name ?? entry.phone}`}
                            onClick={() =>
                              void handleDelete('user', entry.id, entry.name ?? entry.phone)
                            }
                          >
                            <Trash2 className="h-4 w-4 text-red" />
                          </Button>
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredUsers.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="py-8 text-center text-ink-muted">
                        No users found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </section>
        )}

        {page === 'businesses' && (
          <section className="space-y-4">
            {sectionErrors.businesses && <Alert tone="error">{sectionErrors.businesses}</Alert>}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <Input
                  className="pl-9"
                  placeholder="Search businesses"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <Button size="sm" onClick={() => openCreate('business')}>
                <Plus className="h-4 w-4" /> Add business
              </Button>
            </div>

            {loadingData && businesses.length === 0 ? (
              <Skeleton className="h-64" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableCell as="th">Business</TableCell>
                    <TableCell as="th">Owner</TableCell>
                    <TableCell as="th">Members</TableCell>
                    <TableCell as="th">Points / currency</TableCell>
                    <TableCell as="th">Status</TableCell>
                    <TableCell as="th" className="text-right">
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBusinesses.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>
                        <Link className="block font-medium text-ink underline-offset-4 hover:underline" href={`/admin/businesses/${encodeURIComponent(entry.id)}`}>
                          {entry.name}
                        </Link>
                        <span className="block text-[0.72rem] text-ink-muted">
                          {entry.category}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="block">{entry.owner?.name ?? '—'}</span>
                        <span className="block font-mono text-[0.72rem] text-ink-muted">
                          {entry.owner?.phone ?? ''}
                        </span>
                      </TableCell>
                      <TableCell>{entry.memberCount ?? 0}</TableCell>
                      <TableCell>{entry.pointsPerCurrency}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-2">
                          <Switch
                            checked={entry.active}
                            label={`Toggle ${entry.name}`}
                            onCheckedChange={() => void toggleBusiness(entry)}
                          />
                          <Badge tone={entry.active ? 'green' : 'red'}>
                            {entry.active ? 'Active' : 'Suspended'}
                          </Badge>
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="inline-flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${entry.name}`}
                            onClick={() => openEdit(entry)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${entry.name}`}
                            onClick={() => void handleDelete('business', entry.id, entry.name)}
                          >
                            <Trash2 className="h-4 w-4 text-red" />
                          </Button>
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredBusinesses.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="py-8 text-center text-ink-muted">
                        No businesses found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </section>
        )}

        {page === 'rewards' && (
          <section className="space-y-4">
            {sectionErrors.rewards && <Alert tone="error">{sectionErrors.rewards}</Alert>}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl text-ink">Rewards</h2>
                <p className="text-sm text-ink-muted">Every reward across the platform.</p>
              </div>
              <Button size="sm" onClick={() => openCreate('reward')}>
                <Plus className="h-4 w-4" /> Add reward
              </Button>
            </div>

            {loadingData && rewards.length === 0 ? (
              <Skeleton className="h-64" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableCell as="th">Title</TableCell>
                    <TableCell as="th">Business</TableCell>
                    <TableCell as="th">Points</TableCell>
                    <TableCell as="th">Stock</TableCell>
                    <TableCell as="th">Status</TableCell>
                    <TableCell as="th" className="text-right">
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rewards.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="font-medium text-ink">{entry.title}</TableCell>
                      <TableCell>{businessNames.get(entry.businessId) ?? '—'}</TableCell>
                      <TableCell>{formatNumber(entry.pointsCost)}</TableCell>
                      <TableCell>{entry.stock === null ? '∞' : entry.stock}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-2">
                          <Switch
                            checked={entry.active}
                            label={`Toggle ${entry.title}`}
                            onCheckedChange={() => void toggleReward(entry)}
                          />
                          <Badge tone={entry.active ? 'green' : 'red'}>
                            {entry.active ? 'Active' : 'Paused'}
                          </Badge>
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="inline-flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${entry.title}`}
                            onClick={() => openEdit(entry)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${entry.title}`}
                            onClick={() => void handleDelete('reward', entry.id, entry.title)}
                          >
                            <Trash2 className="h-4 w-4 text-red" />
                          </Button>
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                  {rewards.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="py-8 text-center text-ink-muted">
                        No rewards found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </section>
        )}

        {page === 'loyalty' && (
          <section className="space-y-4">
            {sectionErrors.businesses && <Alert tone="error">{sectionErrors.businesses}</Alert>}
            <div>
              <h2 className="font-display text-xl text-ink">Loyalty programs</h2>
              <p className="text-sm text-ink-muted">
                Select a business to manage its visit stamps, prize wheel, and rewards.
              </p>
            </div>
            {loadingData && businesses.length === 0 ? (
              <Skeleton className="h-64" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableCell as="th">Business</TableCell>
                    <TableCell as="th">Visit stamps</TableCell>
                    <TableCell as="th">Prize wheel</TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {businesses.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>
                        <Link className="font-medium text-ink underline-offset-4 hover:underline" href={`/admin/businesses/${encodeURIComponent(entry.id)}`}>
                          {entry.name}
                        </Link>
                      </TableCell>
                      <TableCell>{entry.visitTarget > 0 ? `${entry.visitTarget} visits · ${entry.visitReward || 'No reward set'}` : 'Off'}</TableCell>
                      <TableCell>{entry.wheelEnabled ? `${formatNumber(entry.wheelCost)} points per spin` : 'Off'}</TableCell>
                    </TableRow>
                  ))}
                  {businesses.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3} className="py-8 text-center text-ink-muted">No businesses found</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </section>
        )}

        <Dialog open={editor !== null} onOpenChange={(open) => !open && closeEditor()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editor?.mode === 'create' ? 'Add' : 'Edit'}{' '}
                {editor?.type === 'user'
                  ? 'user'
                  : editor?.type === 'business'
                    ? 'business'
                    : 'reward'}
              </DialogTitle>
              <DialogDescription>
                {editor?.type === 'user'
                  ? 'Users can hold more than one role. At least one role is required.'
                  : editor?.type === 'business'
                    ? 'Suspended businesses stay visible to admins but are hidden from members.'
                    : 'Rewards are visible to members while active and in stock.'}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {editor?.type === 'user' && (
                <>
                  <Field label="Phone">
                    <Input
                      value={editor.values.phone}
                      onChange={(event) => patchUser({ phone: event.target.value })}
                      placeholder="+966500000000"
                      inputMode="tel"
                      required
                    />
                  </Field>
                  <Field label="Name" hint="Optional">
                    <Input
                      value={editor.values.name}
                      onChange={(event) => patchUser({ name: event.target.value })}
                      placeholder="Full name"
                    />
                  </Field>
                  <Field label="Roles">
                    <span className="flex flex-wrap gap-2">
                      {roleOptions.map((role) => {
                        const active = editor.values.roles.includes(role);
                        return (
                          <button
                            key={role}
                            type="button"
                            onClick={() => toggleRole(role)}
                            className={`rounded-full border px-3 py-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.08em] transition-colors ${
                              active
                                ? 'border-gold-deep/30 bg-gold-soft text-gold-deep'
                                : 'border-line bg-white/70 text-ink-muted hover:text-ink'
                            }`}
                          >
                            {role}
                          </button>
                        );
                      })}
                    </span>
                  </Field>
                </>
              )}

              {editor?.type === 'business' && (
                <>
                  <Field label="Name">
                    <Input
                      value={editor.values.name}
                      onChange={(event) => patchBusiness({ name: event.target.value })}
                      required
                    />
                  </Field>
                  <Field label="Category">
                    <Input
                      value={editor.values.category}
                      onChange={(event) => patchBusiness({ category: event.target.value })}
                      placeholder="Coffee, Beauty, Retail…"
                      required
                    />
                  </Field>
                  <Field label="Phone" hint="Optional">
                    <Input
                      value={editor.values.phone}
                      onChange={(event) => patchBusiness({ phone: event.target.value })}
                      inputMode="tel"
                    />
                  </Field>
                  <Field label="Points per currency">
                    <Input
                      type="number"
                      min="0"
                      step="0.1"
                      value={editor.values.pointsPerCurrency}
                      onChange={(event) =>
                        patchBusiness({ pointsPerCurrency: event.target.value })
                      }
                    />
                  </Field>
                  <div className="flex items-center justify-between rounded-xl border border-line bg-white/60 px-3.5 py-3">
                    <div>
                      <p className="text-[0.82rem] font-medium text-ink">Active</p>
                      <p className="text-[0.72rem] text-ink-muted">
                        Inactive businesses are suspended.
                      </p>
                    </div>
                    <Switch
                      checked={editor.values.active}
                      label="Business active"
                      onCheckedChange={(checked) => patchBusiness({ active: checked })}
                    />
                  </div>
                </>
              )}

              {editor?.type === 'reward' && (
                <>
                  <Field label="Title">
                    <Input
                      value={editor.values.title}
                      onChange={(event) => patchReward({ title: event.target.value })}
                      required
                    />
                  </Field>
                  <Field label="Business">
                    <Select
                      value={editor.values.businessId}
                      onChange={(event) => patchReward({ businessId: event.target.value })}
                      required
                    >
                      <SelectItem value="">Select a business</SelectItem>
                      {businesses.map((entry) => (
                        <SelectItem key={entry.id} value={entry.id}>
                          {entry.name}
                        </SelectItem>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Points cost">
                    <Input
                      type="number"
                      min="1"
                      value={editor.values.pointsCost}
                      onChange={(event) => patchReward({ pointsCost: event.target.value })}
                      required
                    />
                  </Field>
                  <Field label="Stock" hint="Leave blank for unlimited">
                    <Input
                      type="number"
                      min="0"
                      value={editor.values.stock}
                      onChange={(event) => patchReward({ stock: event.target.value })}
                    />
                  </Field>
                  <div className="flex items-center justify-between rounded-xl border border-line bg-white/60 px-3.5 py-3">
                    <div>
                      <p className="text-[0.82rem] font-medium text-ink">Active</p>
                      <p className="text-[0.72rem] text-ink-muted">
                        Paused rewards cannot be redeemed.
                      </p>
                    </div>
                    <Switch
                      checked={editor.values.active}
                      label="Reward active"
                      onCheckedChange={(checked) => patchReward({ active: checked })}
                    />
                  </div>
                </>
              )}

              {formError && <Alert tone="error">{formError}</Alert>}

              <DialogFooter>
                <Button type="button" variant="secondary" onClick={closeEditor}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  {editor?.mode === 'create' ? 'Create' : 'Save changes'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
