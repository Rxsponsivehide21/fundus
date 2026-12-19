import { X, Send, MessageCircle, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, useRef, useEffect, useCallback } from 'react';
import { projectId, publicAnonKey } from '/utils/supabase/info';
import { supabase } from '../../lib/supabase';

const BASE = `https://${projectId}.supabase.co/functions/v1/make-server-3f69e9c8`;

async function getAuthHeaders() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Please sign in to use customer support.');
  return {
    apikey: publicAnonKey,
    'Content-Type': 'application/json',
    Authorization: `Bearer ${session.access_token}`,
  };
}

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'agent';
  timestamp: string;
  agentType?: 'admin' | 'ai';
  context?: ChatContext;
}

export interface ChatContext {
  channel: 'support' | 'sales';
  challenge?: string;
  paymentMethod?: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string;
  context?: ChatContext;
}

export function CustomerCareChat({ isOpen, onClose, userEmail, context = { channel: 'support' } }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const scrollBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'auto' });
  };
  useEffect(scrollBottom, [messages.length]);

  const fetchMessages = useCallback(async () => {
    if (!userEmail) return;
    try {
      const res = await fetch(`${BASE}/chat/messages/${encodeURIComponent(userEmail)}`, { headers: await getAuthHeaders() });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data.messages)) {
        // Polling should not trigger a render/scroll when nothing changed.
        setMessages((previous) => {
          const next = data.messages as Message[];
          if (
            previous.length === next.length &&
            previous.every((message, index) => {
              const incoming = next[index];
              return message.id === incoming.id && message.text === incoming.text && message.sender === incoming.sender && message.timestamp === incoming.timestamp;
            })
          ) {
            return previous;
          }
          return next;
        });
        setError(null);
      }
    } catch (e) {
      console.error('[Chat] fetch error:', e);
      setError('Could not connect to support. Please try again.');
    }
  }, [userEmail]);

  // Load on open + poll every 4s
  useEffect(() => {
    if (!isOpen || !userEmail) return;
    fetchMessages();
    const t = setInterval(fetchMessages, 4000);
    return () => clearInterval(t);
  }, [isOpen, userEmail, fetchMessages]);

  if (!isOpen) return null;

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !userEmail || sending) return;
    const text = input.trim();
    setInput('');
    setSending(true);
    setError(null);

    // Optimistic UI
    const optimistic: Message = {
      id: `tmp-${Date.now()}`,
      text,
      sender: 'user',
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);

    let messageSent = false;
    try {
      const res = await fetch(`${BASE}/chat/send`, {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ text, context }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      messageSent = true;
      await fetchMessages(); // Sync with server (removes optimistic, gets real)
      if (context.channel === 'sales') {
        try {
          const aiResponse = await fetch(`${BASE}/chat/ai`, {
            method: 'POST',
            headers: await getAuthHeaders(),
            body: JSON.stringify({ text, context }),
          });
          if (!aiResponse.ok) {
            console.warn('[Chat] AI assistant unavailable:', aiResponse.status);
            setError('Your sales message was sent. The live AI assistant is temporarily unavailable.');
          } else {
            await fetchMessages();
          }
        } catch (aiError) {
          console.warn('[Chat] AI assistant request failed:', aiError);
          setError('Your sales message was sent. The live AI assistant is temporarily unavailable.');
        }
      }
    } catch (e) {
      console.error('[Chat] send error:', e);
      setError(messageSent
        ? 'Your message was sent, but the conversation could not refresh.'
        : 'Failed to send message. Please try again.');
      if (!messageSent) setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
    } finally {
      setSending(false);
    }
  };

  const fmt = (ts: string) =>
    new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      className="fixed bottom-6 right-4 sm:right-6 z-50 flex flex-col rounded-2xl overflow-hidden shadow-2xl w-[calc(100vw-2rem)] sm:w-96"
      style={{
        background: 'rgba(8,8,8,0.97)',
        border: '1px solid rgba(255,255,255,0.1)',
        backdropFilter: 'blur(24px)',
        maxHeight: '520px',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3.5 shrink-0"
        style={{ background: 'linear-gradient(135deg, #dc2626, #ef4444)' }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            <MessageCircle size={15} className="text-white" />
          </div>
          <div>
            <div className="text-white text-sm font-semibold">
              {context.channel === 'sales' ? 'Chat with Sales' : 'FundusEC Support'}
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-green-300 animate-pulse" />
              <span className="text-white/80 text-xs">
                {context.channel === 'sales' ? 'Sales team · live AI' : 'Live — we reply fast'}
              </span>
            </div>
          </div>
        </div>
        <button onClick={onClose} className="text-white/70 hover:text-white transition p-1">
          <X size={18} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ minHeight: 0, maxHeight: '380px' }}>
        {/* Welcome note - always shown */}
        <div className="text-center">
          <span
            className="inline-block px-3 py-1 rounded-full text-xs text-gray-500"
            style={{ background: 'rgba(255,255,255,0.05)' }}
          >
            Chat started — a team member will reply shortly
          </span>
        </div>

        {context.channel === 'sales' && (
          <div
            className="rounded-xl px-3 py-2.5 text-xs text-gray-300"
            style={{ background: 'rgba(255,255,255,.045)', border: '1px solid rgba(255,255,255,.07)' }}
          >
            <div className="font-medium text-white">{context.challenge}</div>
            <div className="text-gray-500 mt-1">Preferred payment: {context.paymentMethod}</div>
          </div>
        )}

        {messages.length === 0 && !error && (
          <div className="flex justify-start">
            <div
              className="max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm text-gray-300"
              style={{ background: 'rgba(255,255,255,0.08)', borderBottomLeftRadius: '4px' }}
            >
              {context.channel === 'sales'
                ? 'Hi! Tell us what you would like to know about your challenge.'
                : 'Hi! Welcome to FundusEC. How can we help you today?'}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className="max-w-[80%]">
              <div
                className="px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed"
                style={
                  msg.sender === 'user'
                    ? {
                        background: 'linear-gradient(135deg, #dc2626, #ef4444)',
                        color: '#fff',
                        borderBottomRightRadius: '4px',
                        opacity: msg.id.startsWith('tmp-') ? 0.7 : 1,
                      }
                    : {
                        background: 'rgba(255,255,255,0.09)',
                        color: '#e5e7eb',
                        borderBottomLeftRadius: '4px',
                      }
                }
              >
                {msg.text}
              </div>
              <div className={`text-xs text-gray-600 mt-1 ${msg.sender === 'user' ? 'text-right' : 'text-left'}`}>
                {msg.agentType === 'ai' ? 'Live AI' : msg.sender === 'agent' ? 'Sales team' : 'You'} · {fmt(msg.timestamp)}
              </div>
            </div>
          </div>
        ))}

        {error && (
          <div className="text-center">
            <span className="text-red-400 text-xs">{error}</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={sendMessage}
        className="flex items-center gap-2 px-3 py-3 shrink-0"
        style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message..."
          disabled={sending}
          className="flex-1 bg-transparent text-white text-sm placeholder-gray-600 focus:outline-none"
          autoComplete="off"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="w-8 h-8 rounded-full flex items-center justify-center transition-all disabled:opacity-30 shrink-0"
          style={{ background: 'linear-gradient(135deg, #dc2626, #ef4444)' }}
        >
          {sending ? <Loader2 size={13} className="text-white animate-spin" /> : <Send size={13} className="text-white" />}
        </button>
      </form>
    </motion.div>
  );
}
