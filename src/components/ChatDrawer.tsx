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
      className="m-auto w-full max-w-md rounded-2xl bg-white p-0 shadow-2xl border border-slate-200 text-slate-900"
    >
      <div className="flex flex-col max-h-[85vh]">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-teal-800 text-white rounded-t-2xl">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5" aria-hidden="true" />
            <div>
              <h2 id="chat-dialog-title" className="font-bold text-sm">
                {peerName}
              </h2>
              <div className="text-xs text-teal-100">{t(lang, 'chatTitle')}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="rounded-lg p-2 hover:bg-teal-700 text-white min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 min-h-[240px]">
          {messages.length === 0 ? (
            <p className="text-center text-xs text-slate-600 pt-8">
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
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-xs ${
                      mine
                        ? 'bg-teal-700 text-white rounded-br-none'
                        : 'bg-white border border-slate-200 text-slate-900 rounded-bl-none'
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[11px] text-slate-600 mt-0.5 px-1">{m.senderName}</span>
                </div>
              );
            })
          )}
          <div ref={listEndRef} />
        </div>

        {error && (
          <div role="alert" className="px-4 py-2 text-xs bg-rose-50 text-rose-800 border-t border-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={sendMessage} className="p-3 border-t border-slate-200 bg-white flex gap-2 rounded-b-2xl">
          <input
            id="chat-message-input"
            name="message"
            type="text"
            aria-label={t(lang, 'chatPlaceholder')}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t(lang, 'chatPlaceholder')}
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm min-h-[44px]"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="rounded-xl bg-teal-700 text-white px-4 py-2 text-sm font-semibold hover:bg-teal-800 disabled:opacity-50 inline-flex items-center gap-1.5 min-h-[44px]"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{t(lang, 'send')}</span>
          </button>
        </form>
      </div>
    </dialog>
  );
}
