import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

/**
 * Standard @supabase/ssr client for Next.js App Router when live Supabase credentials exist.
 * Note per blueprint p.31: browser/server refresh requires standard Supabase cookie handling.
 */
export async function createSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return null;
  }

  const cookieStore = await cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Component read-only context; middleware handles refresh.
        }
      },
    },
  });
}
