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
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
        {lang === 'hi' ? 'उपयोगकर्ता और खाता नियंत्रण' : 'Users & Account Controls'}
      </h1>
      {users.length === 0 ? (
        <div className="lt-card p-6 text-sm text-[var(--lt-ink-muted)]">
          {lang === 'hi' ? 'कोई उपयोगकर्ता नहीं मिला।' : 'No users found.'}
        </div>
      ) : (
        <div className="grid gap-3.5">
          {users.map((u) => (
            <div key={u.id} className="lt-card p-5 flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="space-y-0.5">
                <div className="font-medium text-[var(--lt-ink)]">
                  {u.displayName} <span className="text-xs font-normal text-[var(--lt-ink-muted)]">({u.id})</span>
                </div>
                <div className="text-xs text-[var(--lt-ink-muted)]">
                  {lang === 'hi' ? 'भूमिकाएं' : 'Roles'}: {u.roles.join(', ')} • MFA: {u.aal}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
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
