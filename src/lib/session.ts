import { cookies } from 'next/headers';
import { getStore } from '@/lib/store';
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { ensureSupabaseUser, fetchSupabaseUser } from '@/lib/supabase/sync';
import type { Language, User } from '@/modules/types';

export const SESSION_COOKIE = 'lt_session_uid';
export const LANG_COOKIE = 'lt_lang';

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const uid = cookieStore.get(SESSION_COOKIE)?.value;
  const store = getStore();

  if (uid) {
    const localUser = store.users.get(uid);
    if (localUser) return localUser;

    if (isSupabaseConfigured()) {
      const dbUser = await fetchSupabaseUser(uid);
      if (dbUser) {
        store.users.set(dbUser.id, dbUser);
        return dbUser;
      }
    }
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      const authUser = data?.user;
      if (authUser) {
        const cached = store.users.get(authUser.id);
        if (cached) return cached;

        const provisioned = await ensureSupabaseUser({
          id: authUser.id,
          phoneE164: authUser.phone ?? null,
          email: authUser.email ?? null,
          displayName:
            (authUser.user_metadata?.display_name as string | undefined) ??
            authUser.phone ??
            authUser.email ??
            'LocalTrust User',
        });
        if (provisioned) {
          store.users.set(provisioned.id, provisioned);
          return provisioned;
        }
      }
    }
  }

  return null;
}

export async function getCurrentLanguage(): Promise<Language> {
  const cookieStore = await cookies();
  const lang = cookieStore.get(LANG_COOKIE)?.value;
  return lang === 'en' ? 'en' : 'hi';
}
