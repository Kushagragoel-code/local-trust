import { getStore } from '@/lib/store';
import { StatusBadge } from '@/components/AppShell';
import { UserSuspendButton } from '@/components/AdminActions';

export default function AdminUsersPage() {
  const store = getStore();
  const users = Array.from(store.users.values());

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Users &amp; Account Controls</h1>
      <div className="grid gap-3">
        {users.map((u) => (
          <div key={u.id} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <div className="font-bold">{u.displayName} <span className="text-xs font-normal text-slate-500">({u.id})</span></div>
              <div className="text-xs text-slate-500">Roles: {u.roles.join(', ')} • MFA: {u.aal}</div>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge label={u.accountStatus} tone={u.accountStatus === 'active' ? 'success' : 'danger'} />
              <UserSuspendButton userId={u.id} currentStatus={u.accountStatus} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
