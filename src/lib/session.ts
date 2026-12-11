import { cookies } from 'next/headers';
import { getStore } from '@/lib/store';
import type { Language, User } from '@/modules/types';

export const SESSION_COOKIE = 'lt_session_uid';
export const LANG_COOKIE = 'lt_lang';

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const uid = cookieStore.get(SESSION_COOKIE)?.value;
  if (!uid) return null;
  const user = getStore().users.get(uid);
  return user ?? null;
}

export async function getCurrentLanguage(): Promise<Language> {
  const cookieStore = await cookies();
  const lang = cookieStore.get(LANG_COOKIE)?.value;
  return lang === 'en' ? 'en' : 'hi';
}
