import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/session';
import { getStore } from '@/lib/store';

const SendChatSchema = z.object({
  threadId: z.string().min(3),
  text: z.string().min(1).max(500),
});

function canAccessThread(userId: string, roles: string[], aal: string, threadId: string): boolean {
  const parts = threadId.split(':');
  if (parts.length !== 2) return false;
  const [customerId, proId] = parts;
  if (userId === customerId || userId === proId) return true;
  return aal === 'aal2' && roles.some((r) => ['support', 'super_admin'].includes(r));
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  if (user.accountStatus !== 'active') return NextResponse.json({ error: 'ACCOUNT_SUSPENDED' }, { status: 403 });

  const url = new URL(req.url);
  const threadId = url.searchParams.get('threadId');
  if (!threadId) return NextResponse.json({ error: 'THREAD_ID_REQUIRED' }, { status: 400 });
  if (!canAccessThread(user.id, user.roles, user.aal, threadId)) {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }

  const messages = getStore().chatMessages.get(threadId) ?? [];
  return NextResponse.json({ ok: true, messages });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  if (user.accountStatus !== 'active') return NextResponse.json({ error: 'ACCOUNT_SUSPENDED' }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = SendChatSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  if (!canAccessThread(user.id, user.roles, user.aal, parsed.data.threadId)) {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }

  const store = getStore();
  const list = store.chatMessages.get(parsed.data.threadId) ?? [];
  const msg = {
    id: randomUUID(),
    senderId: user.id,
    senderName: user.displayName,
    text: parsed.data.text,
    createdAt: new Date().toISOString(),
  };
  list.push(msg);
  store.chatMessages.set(parsed.data.threadId, list);

  return NextResponse.json({ ok: true, message: msg, messages: list });
}
