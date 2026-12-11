import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { StatusBadge } from '@/components/AppShell';
import { UserSuspendButton } from '@/components/AdminActions';

export default async function AdminUsersPage() {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  const store = getStore();
  const users = Array.from(store.users.values());
  const canManageUsers = Boolean(user?.roles.includes('super_admin'));

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">
        {lang === 'hi' ? 'उपयोगकर्ता और खाता नियंत्रण' : 'Users & Account Controls'}
      </h1>
      {users.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
          {lang === 'hi' ? 'कोई उपयोगकर्ता नहीं मिला।' : 'No users found.'}
        </div>
      ) : (
        <div className="grid gap-3">
          {users.map((u) => (
            <div key={u.id} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
              <div>
                <div className="font-bold">
                  {u.displayName} <span className="text-xs font-normal text-slate-600">({u.id})</span>
                </div>
                <div className="text-xs text-slate-600">
                  {lang === 'hi' ? 'भूमिकाएं' : 'Roles'}: {u.roles.join(', ')} • MFA: {u.aal}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge
                  label={
                    u.accountStatus === 'active'
                      ? lang === 'hi'
                        ? 'सक्रिय'
                        : 'active'
                      : lang === 'hi'
                        ? 'निलंबित'
                        : u.accountStatus
                  }
                  tone={u.accountStatus === 'active' ? 'success' : 'danger'}
                />
                {canManageUsers && <UserSuspendButton userId={u.id} currentStatus={u.accountStatus} lang={lang} />}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
