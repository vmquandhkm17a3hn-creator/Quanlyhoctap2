import { useEffect, useRef, useState, useCallback } from 'react';
import { Send, Search, Phone, Video, Info, Smile } from 'lucide-react';
import { T, Avatar, useAppear, appear, Spinner } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Message, User } from '../types';

interface Room {
  user: User;
  lastMsg: string;
  lastAt: string;
  unread: number;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60_000) return 'Vừa xong';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} phút`;
  if (diff < 86_400_000)
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

function msgTime(iso: string) {
  return new Date(iso).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Kiểu bo góc giống Messenger: cụm liên tiếp bo nhẹ hơn ở giữa
function getBubbleRadius(from: 'me' | 'them', pos: 'solo' | 'first' | 'middle' | 'last') {
  const R = 18;
  const r = 4;
  if (from === 'me') {
    if (pos === 'solo')   return `${R}px ${R}px ${r}px ${R}px`;
    if (pos === 'first')  return `${R}px ${R}px ${r}px ${R}px`;
    if (pos === 'middle') return `${R}px ${r}px ${r}px ${R}px`;
    if (pos === 'last')   return `${R}px ${r}px ${R}px ${R}px`;
  } else {
    if (pos === 'solo')   return `${R}px ${R}px ${R}px ${r}px`;
    if (pos === 'first')  return `${R}px ${R}px ${R}px ${r}px`;
    if (pos === 'middle') return `${r}px ${R}px ${R}px ${r}px`;
    if (pos === 'last')   return `${r}px ${R}px ${R}px ${R}px`;
  }
  return `${R}px`;
}

// Phân nhóm tin nhắn liên tiếp cùng người gửi
interface DisplayMessage {
  id: string;
  content: string;
  from: 'me' | 'them';
  time: string;
  pos: 'solo' | 'first' | 'middle' | 'last';
  showAvatar: boolean;
  showTime: boolean;
}

function groupMessages(msgs: Message[], myId: string): DisplayMessage[] {
  const result: DisplayMessage[] = [];
  for (let i = 0; i < msgs.length; i++) {
    const m = msgs[i];
    const from: 'me' | 'them' = m.sender_id === myId ? 'me' : 'them';
    const prevSame = i > 0 && msgs[i - 1].sender_id === m.sender_id;
    const nextSame = i < msgs.length - 1 && msgs[i + 1].sender_id === m.sender_id;
    let pos: 'solo' | 'first' | 'middle' | 'last';
    if (!prevSame && !nextSame) pos = 'solo';
    else if (!prevSame) pos = 'first';
    else if (!nextSame) pos = 'last';
    else pos = 'middle';

    result.push({
      id: m.id,
      content: m.content,
      from,
      time: msgTime(m.created_at),
      pos,
      showAvatar: from === 'them' && (!nextSame),
      showTime: pos === 'solo' || pos === 'last',
    });
  }
  return result;
}

// ─── TypingDots ────────────────────────────────────────────────────────────────

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: 4, padding: '10px 14px', alignItems: 'center' }}>
      {[0, 1, 2].map(i => (
        <div
          key={i}
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: '#bbb',
            animation: `typingBounce 1.2s ease-in-out ${i * 0.2}s infinite`,
          }}
        />
      ))}
      <style>{`
        @keyframes typingBounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-6px); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function ChatsPage() {
  const { supaUser } = useAuth();

  const [rooms, setRooms] = useState<Room[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selected, setSelected] = useState<User | null>(null);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [typing, setTyping] = useState(false);
  const [sending, setSending] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const show = useAppear(80);

  // ── scroll xuống cuối ──
  const scrollBottom = useCallback((smooth = true) => {
    setTimeout(() => {
      bottomRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    }, 60);
  }, []);

  // ── fetch rooms ──
  useEffect(() => {
    if (!supaUser) return;
    fetchRooms();
  }, [supaUser]);

  async function fetchRooms() {
    const { data: instructors } = await supabase
      .from('courses')
      .select('instructor')
      .limit(20);

    const unique = [...new Set(instructors?.map(i => i.instructor) || [])];

    const mock: Room[] = unique.map((name, i) => ({
      user: {
        id: `instructor-${i}`,
        email: '',
        full_name: name,
        level: 'Advanced',
        created_at: '',
      },
      lastMsg: i === 0 ? 'Xin chào, bạn có câu hỏi gì không?' : 'Nhấn để bắt đầu trò chuyện',
      lastAt: new Date(Date.now() - i * 3_600_000).toISOString(),
      unread: i === 0 ? 2 : 0,
    }));

    setRooms(mock);
  }

  // ── realtime subscription ──
  useEffect(() => {
    if (!selected || !supaUser) return;

    fetchMessages();

    const channel = supabase
      .channel(`chat-${supaUser.id}-${selected.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${supaUser.id}`,
        },
        payload => {
          const msg = payload.new as Message;
          if (msg.sender_id === selected.id) {
            setMessages(prev => [...prev, msg]);
            setTyping(false);
            scrollBottom();
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [selected, supaUser]);

  async function fetchMessages() {
    if (!supaUser || !selected) return;
    setLoading(true);
    const { data } = await supabase
      .from('messages')
      .select('*')
      .or(
        `and(sender_id.eq.${supaUser.id},receiver_id.eq.${selected.id}),and(sender_id.eq.${selected.id},receiver_id.eq.${supaUser.id})`
      )
      .order('created_at', { ascending: true })
      .limit(50);
    setMessages((data || []) as Message[]);
    setLoading(false);
    scrollBottom(false);
  }

  // ── gửi tin nhắn ──
  async function sendMessage() {
    if (!text.trim() || !supaUser || !selected || sending) return;
    const content = text.trim();
    setText('');
    setSending(true);

    const optimistic: Message = {
      id: `opt-${Date.now()}`,
      sender_id: supaUser.id,
      receiver_id: selected.id,
      content,
      read: false,
      created_at: new Date().toISOString(),
    };

    // Hiển thị ngay (optimistic)
    setMessages(prev => [...prev, optimistic]);
    scrollBottom();

    const { data } = await supabase
      .from('messages')
      .insert({ sender_id: supaUser.id, receiver_id: selected.id, content, read: false })
      .select()
      .single();

    // Thay thế optimistic bằng data thật
    if (data) {
      setMessages(prev => prev.map(m => m.id === optimistic.id ? (data as Message) : m));
    }

    setSending(false);

    // Cập nhật room lastMsg
    setRooms(prev => prev.map(r =>
      r.user.id === selected.id
        ? { ...r, lastMsg: content, lastAt: new Date().toISOString(), unread: 0 }
        : r
    ));

    // Simulate instructor reply (chỉ khi id là mock)
    if (selected.id.startsWith('instructor-')) {
      setTyping(true);
      setTimeout(async () => {
        const reply = `Cảm ơn bạn đã nhắn tin! Tôi sẽ phản hồi về "${content}" sớm nhất có thể.`;
        const replyMsg: Message = {
          id: `sim-${Date.now()}`,
          sender_id: selected.id,
          receiver_id: supaUser.id,
          content: reply,
          read: false,
          created_at: new Date().toISOString(),
        };
        setMessages(prev => [...prev, replyMsg]);
        setTyping(false);
        scrollBottom();
        setRooms(prev => prev.map(r =>
          r.user.id === selected.id
            ? { ...r, lastMsg: reply, lastAt: new Date().toISOString() }
            : r
        ));
      }, 1800 + Math.random() * 800);
    }

    inputRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function selectRoom(user: User) {
    setSelected(user);
    setMessages([]);
    setTyping(false);
    setRooms(prev => prev.map(r => r.user.id === user.id ? { ...r, unread: 0 } : r));
  }

  const filteredRooms = rooms.filter(r =>
    r.user.full_name.toLowerCase().includes(search.toLowerCase())
  );

  const displayMessages = groupMessages(messages, supaUser?.id || '');

  // Nếu chưa có message và đã chọn room, hiển thị tin chào
  const welcomeMsg: DisplayMessage | null =
    messages.length === 0 && selected
      ? {
          id: 'welcome',
          content: `Xin chào! Tôi là ${selected.full_name}. Bạn cần hỗ trợ gì không?`,
          from: 'them',
          time: '09:00',
          pos: 'solo',
          showAvatar: true,
          showTime: true,
        }
      : null;

  const allMessages = welcomeMsg
    ? [welcomeMsg, ...displayMessages]
    : displayMessages;

  return (
    <div style={{ display: 'flex', height: '100%', ...appear(show), overflow: 'hidden' }}>

      {/* ═══ LEFT SIDEBAR ═══════════════════════════════════════ */}
      <div
        style={{
          width: 300,
          minWidth: 300,
          borderRight: `1px solid ${T.border}`,
          background: '#fff',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header sidebar */}
        <div style={{ padding: '16px 16px 8px' }}>
          <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 12, color: '#050505' }}>
            Đoạn chat
          </div>
          {/* Search */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: '#f0f2f5',
              padding: '8px 12px',
              borderRadius: 50,
            }}
          >
            <Search size={15} color="#65676b" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Tìm kiếm trên Messenger"
              style={{
                border: 'none',
                flex: 1,
                outline: 'none',
                background: 'transparent',
                fontSize: 15,
                color: '#050505',
              }}
            />
          </div>
        </div>

        {/* Room list */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {filteredRooms.length === 0 && (
            <div style={{ padding: 20, color: '#65676b', textAlign: 'center', fontSize: 14 }}>
              Không tìm thấy cuộc trò chuyện
            </div>
          )}
          {filteredRooms.map(r => {
            const isActive = selected?.id === r.user.id;
            return (
              <div
                key={r.user.id}
                onClick={() => selectRoom(r.user)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '8px 8px',
                  margin: '2px 8px',
                  borderRadius: 10,
                  cursor: 'pointer',
                  background: isActive ? '#e9ebee' : 'transparent',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => {
                  if (!isActive) (e.currentTarget as HTMLElement).style.background = '#f2f2f2';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.background = isActive ? '#e9ebee' : 'transparent';
                }}
              >
                {/* Avatar với online dot */}
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <Avatar name={r.user.full_name} size={52} />
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 2,
                      right: 2,
                      width: 13,
                      height: 13,
                      borderRadius: '50%',
                      background: '#31a24c',
                      border: '2px solid #fff',
                    }}
                  />
                </div>

                {/* Text */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: r.unread > 0 ? 700 : 500,
                      fontSize: 15,
                      color: '#050505',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {r.user.full_name}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      marginTop: 2,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 13,
                        color: r.unread > 0 ? '#050505' : '#65676b',
                        fontWeight: r.unread > 0 ? 600 : 400,
                        flex: 1,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {r.lastMsg}
                    </span>
                    <span style={{ fontSize: 12, color: '#65676b', flexShrink: 0 }}>
                      · {formatTime(r.lastAt)}
                    </span>
                  </div>
                </div>

                {/* Unread badge */}
                {r.unread > 0 && (
                  <div
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: T.purple || '#0084ff',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {r.unread}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ═══ RIGHT CHAT AREA ═════════════════════════════════════ */}
      {selected ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#fff' }}>

          {/* ── Chat header ── */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 16px',
              borderBottom: `1px solid ${T.border}`,
              background: '#fff',
              gap: 12,
            }}
          >
            <div style={{ position: 'relative' }}>
              <Avatar name={selected.full_name} size={40} />
              <div
                style={{
                  position: 'absolute',
                  bottom: 1,
                  right: 1,
                  width: 11,
                  height: 11,
                  borderRadius: '50%',
                  background: '#31a24c',
                  border: '2px solid #fff',
                }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: '#050505' }}>
                {selected.full_name}
              </div>
              <div style={{ fontSize: 12, color: '#31a24c', fontWeight: 500 }}>
                Đang hoạt động
              </div>
            </div>
            {/* Action buttons */}
            {[Phone, Video, Info].map((Icon, i) => (
              <button
                key={i}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#f0f2f5',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: T.purple || '#0084ff',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = '#e4e6ea')}
                onMouseLeave={e => (e.currentTarget.style.background = '#f0f2f5')}
              >
                <Icon size={18} />
              </button>
            ))}
          </div>

          {/* ── Messages area ── */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '16px 16px 8px',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            {loading && (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 20 }}>
                <Spinner />
              </div>
            )}

            {/* Conversation intro */}
            {!loading && (
              <div style={{ textAlign: 'center', padding: '16px 0 24px' }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
                  <Avatar name={selected.full_name} size={64} />
                </div>
                <div style={{ fontWeight: 700, fontSize: 16, color: '#050505' }}>
                  {selected.full_name}
                </div>
                <div style={{ fontSize: 13, color: '#65676b', marginTop: 4 }}>
                  Giảng viên · Academy
                </div>
              </div>
            )}

            {/* Messages */}
            {allMessages.map((msg, idx) => (
              <div key={msg.id}>
                {/* Date separator (đơn giản hóa) */}
                {idx === 0 && !loading && (
                  <div style={{ textAlign: 'center', marginBottom: 12 }}>
                    <span
                      style={{
                        fontSize: 12,
                        color: '#65676b',
                        background: '#fff',
                        padding: '2px 8px',
                      }}
                    >
                      Hôm nay
                    </span>
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: msg.from === 'me' ? 'flex-end' : 'flex-start',
                    alignItems: 'flex-end',
                    gap: 6,
                    marginBottom: msg.pos === 'last' || msg.pos === 'solo' ? 6 : 1,
                  }}
                >
                  {/* Avatar người kia (chỉ hiện ở tin cuối cụm) */}
                  {msg.from === 'them' && (
                    <div style={{ width: 28, flexShrink: 0 }}>
                      {msg.showAvatar ? (
                        <Avatar name={selected.full_name} size={28} />
                      ) : null}
                    </div>
                  )}

                  {/* Bubble */}
                  <div style={{ maxWidth: '65%', display: 'flex', flexDirection: 'column', alignItems: msg.from === 'me' ? 'flex-end' : 'flex-start' }}>
                    <div
                      title={msg.time}
                      style={{
                        padding: '9px 14px',
                        borderRadius: getBubbleRadius(msg.from, msg.pos),
                        background: msg.from === 'me' ? (T.purple || '#0084ff') : '#f0f2f5',
                        color: msg.from === 'me' ? '#fff' : '#050505',
                        fontSize: 15,
                        lineHeight: 1.4,
                        wordBreak: 'break-word',
                        cursor: 'default',
                        userSelect: 'text',
                        transition: 'opacity 0.2s',
                      }}
                    >
                      {msg.content}
                    </div>
                    {/* Timestamp chỉ hiện ở tin cuối cụm */}
                    {msg.showTime && (
                      <div
                        style={{
                          fontSize: 11,
                          color: '#65676b',
                          marginTop: 3,
                          paddingLeft: msg.from === 'them' ? 2 : 0,
                          paddingRight: msg.from === 'me' ? 2 : 0,
                        }}
                      >
                        {msg.time}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {typing && (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, marginBottom: 6 }}>
                <Avatar name={selected.full_name} size={28} />
                <div
                  style={{
                    background: '#f0f2f5',
                    borderRadius: `4px 18px 18px 4px`,
                  }}
                >
                  <TypingDots />
                </div>
              </div>
            )}

            <div ref={bottomRef} style={{ height: 1 }} />
          </div>

          {/* ── Input bar ── */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 12px',
              borderTop: `1px solid ${T.border}`,
              background: '#fff',
            }}
          >
            {/* Emoji button */}
            <button
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: T.purple || '#0084ff',
                flexShrink: 0,
              }}
            >
              <Smile size={22} />
            </button>

            {/* Input */}
            <div
              style={{
                flex: 1,
                background: '#f0f2f5',
                borderRadius: 22,
                padding: '9px 16px',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <input
                ref={inputRef}
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Aa"
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  flex: 1,
                  fontSize: 15,
                  color: '#050505',
                }}
              />
            </div>

            {/* Send button */}
            <button
              onClick={sendMessage}
              disabled={!text.trim() || sending}
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                border: 'none',
                background: text.trim() ? (T.purple || '#0084ff') : 'transparent',
                cursor: text.trim() ? 'pointer' : 'default',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: text.trim() ? '#fff' : '#65676b',
                flexShrink: 0,
                transition: 'background 0.2s, color 0.2s',
              }}
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      ) : (
        /* ── Empty state ── */
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 16,
            background: '#fff',
          }}
        >
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: '#f0f2f5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 36,
            }}
          >
            💬
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#050505' }}>
            Tin nhắn của bạn
          </div>
          <div style={{ fontSize: 15, color: '#65676b', textAlign: 'center', maxWidth: 300 }}>
            Chọn một cuộc trò chuyện từ danh sách bên trái để bắt đầu nhắn tin.
          </div>
        </div>
      )}
    </div>
  );
}