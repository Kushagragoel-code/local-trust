'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Send, X, MessageSquare } from 'lucide-react';
import type { Language } from '@/modules/types';
import { formatErrorMessage, t } from '@/lib/i18n';

interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

export function ChatDrawer({
  threadId,
  peerName,
  currentUserId,
  lang,
  onClose,
}: {
  threadId: string;
  peerName: string;
  currentUserId: string;
  lang: Language;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/chat?threadId=${encodeURIComponent(threadId)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (active && data.ok) setMessages(data.messages);
      } catch {
        // Ignore transient polling errors
      }
    }
    load();
    const timer = setInterval(load, 2500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [threadId]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadId, text: text.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setMessages(data.messages);
        setText('');
      } else {
        setError(formatErrorMessage(lang, data?.error));
      }
    } catch {
      setError(formatErrorMessage(lang, 'NETWORK_ERROR'));
    } finally {
      setSending(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="chat-dialog-title"
      onClose={onClose}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-full max-w-md rounded-[22px] bg-[var(--lt-surface)] p-0 shadow-[var(--lt-shadow-canvas)] border border-[var(--lt-border-strong)] text-[var(--lt-ink)]"
    >
      <div className="flex flex-col max-h-[85vh]">
        <div className="px-5 py-3.5 border-b border-[var(--lt-border)] flex items-center justify-between bg-[var(--lt-card-contrast)] text-[var(--lt-card-contrast-fg)] rounded-t-[22px]">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-[var(--lt-card-contrast-muted)]" strokeWidth={1.6} aria-hidden="true" />
            <div>
              <h2 id="chat-dialog-title" className="font-medium text-sm">
                {peerName}
              </h2>
              <div className="text-xs text-[var(--lt-card-contrast-muted)]">{t(lang, 'chatTitle')}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="rounded-full p-2 hover:bg-white/10 text-[var(--lt-card-contrast-fg)] min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[var(--lt-bg-canvas)] min-h-[240px]">
          {messages.length === 0 ? (
            <p className="text-center text-xs text-[var(--lt-ink-muted)] pt-8">
              {lang === 'hi'
                ? 'बातचीत शुरू करें — समय या काम के बारे में पूछें।'
                : 'Start a conversation — confirm arrival window or job details.'}
            </p>
          ) : (
            messages.map((m) => {
              const mine = m.senderId === currentUserId;
              return (
                <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[80%] rounded-[16px] px-3.5 py-2.5 text-sm ${
                      mine
                        ? 'bg-[var(--lt-accent)] text-[var(--lt-accent-fg)] rounded-br-sm'
                        : 'bg-[var(--lt-surface)] border border-[var(--lt-border)] text-[var(--lt-ink)] rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[11px] text-[var(--lt-ink-muted)] mt-1 px-1">{m.senderName}</span>
                </div>
              );
            })
          )}
          <div ref={listEndRef} />
        </div>

        {error && (
          <div role="alert" className="px-4 py-2 text-xs bg-[var(--lt-danger-bg)] text-[var(--lt-danger-fg)] border-t border-[var(--lt-danger-border)]">
            {error}
          </div>
        )}

        <form onSubmit={sendMessage} className="p-3 border-t border-[var(--lt-border)] bg-[var(--lt-surface)] flex gap-2 rounded-b-[22px]">
          <input
            id="chat-message-input"
            name="message"
            type="text"
            aria-label={t(lang, 'chatPlaceholder')}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t(lang, 'chatPlaceholder')}
            className="lt-input flex-1 rounded-full px-4 py-2 text-sm min-h-[44px]"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="lt-btn-primary px-4 py-2 text-sm disabled:opacity-50"
          >
            <Send className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
            <span>{t(lang, 'send')}</span>
          </button>
        </form>
      </div>
    </dialog>
  );
}
