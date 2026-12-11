'use client';

import React, { useEffect, useState } from 'react';
import { Send, X, MessageSquare } from 'lucide-react';
import type { Language } from '@/modules/types';
import { t } from '@/lib/i18n';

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

  useEffect(() => {
    let active = true;
    async function load() {
      const res = await fetch(`/api/chat?threadId=${encodeURIComponent(threadId)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (active && data.ok) setMessages(data.messages);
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
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadId, text: text.trim() }),
      });
      const data = await res.json();
      if (data.ok) {
        setMessages(data.messages);
        setText('');
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[85vh]">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-teal-800 text-white rounded-t-2xl">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5" aria-hidden="true" />
            <div>
              <div className="font-bold text-sm">{peerName}</div>
              <div className="text-xs text-teal-100">{t(lang, 'chatTitle')}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="rounded-lg p-2 hover:bg-teal-700 text-white min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 min-h-[240px]">
          {messages.length === 0 ? (
            <p className="text-center text-xs text-slate-500 pt-8">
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
                      mine ? 'bg-teal-700 text-white rounded-br-none' : 'bg-white border border-slate-200 text-slate-900 rounded-bl-none'
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 px-1">{m.senderName}</span>
                </div>
              );
            })
          )}
        </div>

        <form onSubmit={sendMessage} className="p-3 border-t border-slate-200 bg-white flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t(lang, 'chatPlaceholder')}
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm min-h-[44px]"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="rounded-xl bg-teal-700 text-white px-4 py-2 text-sm font-semibold hover:bg-teal-800 disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{t(lang, 'send')}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
