import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MessageOutlined, SendOutlined, CloseOutlined, UserOutlined, ArrowLeftOutlined, TeamOutlined, UndoOutlined, CheckOutlined } from '@ant-design/icons';
import { Badge, Avatar } from 'antd';
import chatService from '../../api/chatService';
import api from '../../api/axios';

// ─────────────────────────────────────────────
//  Helper: format timestamp
// ─────────────────────────────────────────────
const formatTime = (ts) => {
    if (!ts) return '';
    return new Date(ts).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
};

// ─────────────────────────────────────────────
//  Shared: single chat message bubble
// ─────────────────────────────────────────────
const MessageBubble = ({ msg, currentUserId, isLast, onRecall }) => {
    const [hovered, setHovered] = useState(false);
    const isMe = msg.sender?.id === currentUserId;

    if (msg.recalled || msg.isRecalled) {
        return (
            <div style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', marginBottom: 2 }}>
                <div style={{
                    padding: '8px 14px', borderRadius: 14, fontSize: 13,
                    fontStyle: 'italic', color: '#aaa', background: '#f5f5f5',
                    border: '1px dashed #ddd'
                }}>
                    🚫 Tin nhắn đã được thu hồi
                </div>
            </div>
        );
    }

    return (
        <div
            style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', marginBottom: 4 }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
        >
            {!isMe && (
                <Avatar size={28} icon={<UserOutlined />}
                    style={{ background: '#0050b3', marginRight: 8, flexShrink: 0, marginTop: 4 }} />
            )}

            <div style={{ maxWidth: '72%', position: 'relative' }}>
                {/* Recall button — only for sender, on hover */}
                {isMe && hovered && onRecall && (
                    <button
                        onClick={() => onRecall(msg.id)}
                        title="Thu hồi tin nhắn"
                        style={{
                            position: 'absolute', top: '50%', right: 'calc(100% + 6px)',
                            transform: 'translateY(-50%)',
                            background: '#fff', border: '1px solid #eee',
                            borderRadius: 8, padding: '3px 7px', cursor: 'pointer',
                            fontSize: 11, color: '#ff7875', boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                            display: 'flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap'
                        }}
                    >
                        <UndoOutlined style={{ fontSize: 10 }} /> Thu hồi
                    </button>
                )}

                <div style={{
                    background: isMe ? 'linear-gradient(135deg, #0050b3, #1890ff)' : '#f4f7fe',
                    color: isMe ? 'white' : '#2b3674',
                    padding: '10px 14px',
                    borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    fontSize: 14, lineHeight: 1.5,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
                }}>
                    {msg.content}
                    <div style={{ fontSize: 10, opacity: 0.6, marginTop: 4, textAlign: isMe ? 'right' : 'left' }}>
                        {formatTime(msg.createdAt)}
                    </div>
                </div>

                {/* Read receipt — only show on last sent message */}
                {isMe && isLast && (
                    <div style={{ fontSize: 10, textAlign: 'right', marginTop: 2, color: msg.read || msg.isRead ? '#1890ff' : '#aaa', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 3 }}>
                        <CheckOutlined style={{ fontSize: 9 }} />
                        <CheckOutlined style={{ fontSize: 9, marginLeft: -5 }} />
                        {msg.read || msg.isRead ? 'Đã xem' : 'Đã nhận'}
                    </div>
                )}
            </div>

            {isMe && (
                <Avatar size={28} icon={<UserOutlined />}
                    style={{ background: '#52c41a', marginLeft: 8, flexShrink: 0, marginTop: 4 }} />
            )}
        </div>
    );
};

// ─────────────────────────────────────────────
//  USER chat widget – simple one-on-one
// ─────────────────────────────────────────────
const UserChatWidget = ({ user }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [unreadCount, setUnreadCount] = useState(0);
    const bottomRef = useRef(null);

    const fetchHistory = useCallback(async () => {
        try {
            const res = await api.get('/chat/history/admin');
            setMessages(res.data || []);
        } catch (error) {
            console.error("Failed to fetch history:", error.response?.data || error);
        }
    }, []);

    const markAsRead = useCallback(async () => {
        try { await api.put('/chat/read/admin'); } catch (_) {}
    }, []);

    useEffect(() => {
        fetchHistory();
        const token = localStorage.getItem('token');
        chatService.connect(token, (newMsg) => {
            if (newMsg.recalledId) {
                setMessages((prev) => prev.map((m) =>
                    m.id === newMsg.recalledId ? { ...m, recalled: true } : m
                ));
            } else {
                fetchHistory();
            }
        }, () => {});

        const poll = setInterval(async () => {
            try {
                const res = await api.get('/chat/history/admin');
                const data = res.data || [];
                setMessages((prev) => {
                    if (data.length !== prev.length) {
                        if (!isOpen && data.length > prev.length) {
                            setUnreadCount((c) => c + (data.length - prev.length));
                        }
                        return data;
                    }
                    // Same count — check if any recalled or read status changed
                    const changed = data.some((d, i) => {
                        const p = prev[i];
                        return !p || d.recalled !== p.recalled || d.isRead !== p.isRead;
                    });
                    return changed ? data : prev;
                });
            } catch (_) {}
        }, 4000);

        return () => { chatService.disconnect(); clearInterval(poll); };
    }, [fetchHistory]);

    useEffect(() => {
        if (isOpen) {
            setUnreadCount(0);
            markAsRead();
        }
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [isOpen, messages, markAsRead]);

    const handleSend = async () => {
        if (!input.trim()) return;
        const text = input;
        setInput('');
        try {
            await api.post('/chat/send', { content: text, recipientId: 'admin' });
            fetchHistory();
        } catch (err) { console.error('Send failed', err); }
    };

    const handleRecall = async (msgId) => {
        try {
            await api.put(`/chat/recall/${msgId}`);
            setMessages((prev) => prev.map((m) => m.id === msgId ? { ...m, recalled: true } : m));
        } catch (err) { console.error('Recall failed', err); }
    };

    // Last message sent by me (for read receipt)
    const lastMsgByMe = [...messages].reverse().find((m) => m.sender?.id === user.id);

    return (
        <div style={{ position: 'fixed', bottom: 100, right: 20, zIndex: 1000 }}>
            {isOpen ? (
                <div style={{
                    width: 360, height: 520, background: 'white', borderRadius: 24,
                    boxShadow: '0 20px 60px rgba(0,0,0,0.15)', display: 'flex',
                    flexDirection: 'column', overflow: 'hidden', border: '1px solid rgba(0,80,179,0.1)'
                }}>
                    {/* Header */}
                    <div style={{
                        background: 'linear-gradient(135deg, #0050b3, #1890ff)',
                        padding: '14px 18px', display: 'flex', alignItems: 'center',
                        justifyContent: 'space-between', color: 'white', flexShrink: 0
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{
                                width: 38, height: 38, borderRadius: 12,
                                background: 'rgba(255,255,255,0.15)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}>
                                <TeamOutlined style={{ fontSize: 18 }} />
                            </div>
                            <div>
                                <div style={{ fontWeight: 800, fontSize: 14 }}>Hỗ trợ trực tuyến</div>
                                <div style={{ fontSize: 11, opacity: 0.8 }}>
                                    <span style={{
                                        display: 'inline-block', width: 6, height: 6,
                                        borderRadius: '50%', background: '#52c41a', marginRight: 5
                                    }} />
                                    Admin đang sẵn sàng
                                </div>
                            </div>
                        </div>
                        <button onClick={() => setIsOpen(false)} style={{
                            background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white',
                            width: 32, height: 32, borderRadius: 10, cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>
                            <CloseOutlined />
                        </button>
                    </div>

                    {/* Messages */}
                    <div style={{ flex: 1, overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {messages.length === 0 && (
                            <div style={{ textAlign: 'center', color: '#a3aed1', fontSize: 13, marginTop: 40 }}>
                                <MessageOutlined style={{ fontSize: 36, marginBottom: 8, display: 'block' }} />
                                Chào {user.username}! Hãy gửi tin nhắn để admin hỗ trợ bạn nhé.
                            </div>
                        )}
                        {messages.map((msg, i) => (
                            <MessageBubble
                                key={msg.id || i}
                                msg={msg}
                                currentUserId={user.id}
                                isLast={msg === lastMsgByMe}
                                onRecall={handleRecall}
                            />
                        ))}
                        <div ref={bottomRef} />
                    </div>

                    {/* Input */}
                    <div style={{ padding: '10px 14px', borderTop: '1px solid #f0f0f0', background: 'white', flexShrink: 0 }}>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <input
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                placeholder="Nhập tin nhắn..."
                                style={{
                                    flex: 1, padding: '10px 14px', border: '2px solid #e8eaf0',
                                    borderRadius: 12, fontSize: 14, outline: 'none', fontFamily: 'inherit',
                                }}
                                onFocus={(e) => e.target.style.borderColor = '#1890ff'}
                                onBlur={(e) => e.target.style.borderColor = '#e8eaf0'}
                            />
                            <button
                                onClick={handleSend} disabled={!input.trim()}
                                style={{
                                    width: 40, height: 40, flexShrink: 0,
                                    background: input.trim() ? 'linear-gradient(135deg, #0050b3, #1890ff)' : '#f0f0f0',
                                    border: 'none', borderRadius: 12,
                                    cursor: input.trim() ? 'pointer' : 'not-allowed',
                                    color: input.trim() ? 'white' : '#ccc',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                                }}
                            >
                                <SendOutlined />
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <Badge count={unreadCount} offset={[-4, 4]}>
                    <button
                        onClick={() => setIsOpen(true)}
                        style={{
                            width: 52, height: 52, borderRadius: '50%',
                            background: 'linear-gradient(135deg, #0050b3, #1890ff)',
                            border: 'none', cursor: 'pointer', color: 'white',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: '0 8px 24px rgba(0,80,179,0.35)', transition: 'transform 0.2s'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                        onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                        title="Hỗ trợ trực tuyến"
                    >
                        <MessageOutlined style={{ fontSize: 22 }} />
                    </button>
                </Badge>
            )}
        </div>
    );
};

// ─────────────────────────────────────────────
//  ADMIN chat widget – multi-conversation panel
// ─────────────────────────────────────────────
const AdminChatWidget = ({ user }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [viewMode, setViewMode] = useState('list');
    const [conversations, setConversations] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [unreadMap, setUnreadMap] = useState({});
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const bottomRef = useRef(null);

    const fetchConversations = useCallback(async () => {
        try {
            const res = await api.get('/chat/admin/conversations');
            setConversations(res.data || []);
        } catch (err) { console.error('fetchConversations error', err); }
    }, []);

    const fetchMessages = useCallback(async (targetUser) => {
        if (!targetUser) return;
        try {
            const res = await api.get(`/chat/history/${targetUser.id}`);
            setMessages(res.data || []);
        } catch (err) { console.error('fetchMessages error', err); }
    }, []);

    useEffect(() => {
        const token = localStorage.getItem('token');

        const handleNewMsg = (msg) => {
            if (msg.recalledId) {
                setMessages((prev) => prev.map((m) =>
                    m.id === msg.recalledId ? { ...m, recalled: true } : m
                ));
                return;
            }
            const senderId = msg.sender?.id;
            if (!senderId) return;
            setConversations((prev) => {
                const exists = prev.find((u) => u.id === senderId);
                if (exists) return [exists, ...prev.filter((u) => u.id !== senderId)];
                return msg.sender ? [msg.sender, ...prev] : prev;
            });
            setUnreadMap((prev) => ({ ...prev, [senderId]: (prev[senderId] || 0) + 1 }));
            setSelectedUser((cur) => {
                if (cur?.id === senderId) {
                    setMessages((prev) => {
                        if (prev.some(m => m.id === msg.id)) return prev;
                        return [...prev, msg];
                    });
                }
                return cur;
            });
        };

        chatService.connect(token, handleNewMsg, () => {
            chatService.subscribeToAdminMessages(handleNewMsg);
            fetchConversations();
        });

        const poll = setInterval(fetchConversations, 5000);
        return () => { chatService.disconnect(); clearInterval(poll); };
    }, [fetchConversations]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSelectUser = async (u) => {
        setSelectedUser(u);
        setViewMode('chat');
        setUnreadMap((prev) => ({ ...prev, [u.id]: 0 }));
        setIsLoadingHistory(true);
        try {
            const res = await api.get(`/chat/history/${u.id}`);
            setMessages(res.data || []);
            // Mark their messages as read
            await api.put(`/chat/read/${u.id}`);
        } catch (error) {
            console.error("handleSelectUser error:", error.response?.data || error);
        }
        finally { setIsLoadingHistory(false); }
    };

    const handleSend = async () => {
        if (!input.trim() || !selectedUser) return;
        const text = input;
        setInput('');
        try {
            await api.post('/chat/send', { content: text, recipientId: String(selectedUser.id) });
            fetchMessages(selectedUser);
        } catch (err) { console.error('Admin send failed', err); }
    };

    const handleRecall = async (msgId) => {
        try {
            await api.put(`/chat/recall/${msgId}`);
            setMessages((prev) => prev.map((m) => m.id === msgId ? { ...m, recalled: true } : m));
        } catch (err) { console.error('Recall failed', err); }
    };

    const totalUnread = Object.values(unreadMap).reduce((a, b) => a + b, 0);
    const lastMsgByAdmin = [...messages].reverse().find((m) => m.sender?.id === user.id);

    return (
        <div style={{ position: 'fixed', bottom: 100, right: 20, zIndex: 1000 }}>
            {isOpen ? (
                <div style={{
                    width: viewMode === 'list' ? 380 : 420, height: 560, background: 'white',
                    borderRadius: 24, boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
                    display: 'flex', flexDirection: 'column', overflow: 'hidden',
                    border: '1px solid rgba(0,80,179,0.1)',
                    transition: 'width 0.3s ease'
                }}>
                    {/* Header */}
                    <div style={{
                        background: 'linear-gradient(135deg, #1b2559, #0050b3)',
                        padding: '14px 18px', display: 'flex', alignItems: 'center',
                        justifyContent: 'space-between', color: 'white', flexShrink: 0
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {viewMode === 'chat' && (
                                <button
                                    onClick={() => { setViewMode('list'); setSelectedUser(null); setMessages([]); }}
                                    style={{
                                        background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white',
                                        width: 30, height: 30, borderRadius: 8, cursor: 'pointer',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                                    }}
                                >
                                    <ArrowLeftOutlined />
                                </button>
                            )}
                            {viewMode === 'list' ? (
                                <>
                                    <div style={{
                                        width: 36, height: 36, borderRadius: 10,
                                        background: 'rgba(255,255,255,0.12)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                                    }}>
                                        <TeamOutlined style={{ fontSize: 18 }} />
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: 800, fontSize: 14 }}>Hỗ trợ học viên</div>
                                        <div style={{ fontSize: 11, opacity: 0.75 }}>{conversations.length} hội thoại</div>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <Avatar size={34} icon={<UserOutlined />} src={selectedUser?.avatar} style={{ background: '#1890ff', flexShrink: 0 }} />
                                    <div>
                                        <div style={{ fontWeight: 800, fontSize: 14 }}>{selectedUser?.username}</div>
                                        <div style={{ fontSize: 11, opacity: 0.75 }}>{selectedUser?.email}</div>
                                    </div>
                                </>
                            )}
                        </div>
                        <button onClick={() => setIsOpen(false)} style={{
                            background: 'rgba(255,255,255,0.12)', border: 'none', color: 'white',
                            width: 30, height: 30, borderRadius: 8, cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>
                            <CloseOutlined />
                        </button>
                    </div>

                    {/* Conversation List */}
                    {viewMode === 'list' && (
                        <div style={{ flex: 1, overflowY: 'auto' }}>
                            {conversations.length === 0 ? (
                                <div style={{ padding: 40, textAlign: 'center', color: '#a3aed1' }}>
                                    <MessageOutlined style={{ fontSize: 40, marginBottom: 12, display: 'block' }} />
                                    <div style={{ fontWeight: 600, fontSize: 14 }}>Chưa có học viên nào nhắn tin</div>
                                </div>
                            ) : conversations.map((u) => (
                                <button
                                    key={u.id}
                                    onClick={() => handleSelectUser(u)}
                                    style={{
                                        width: '100%', display: 'flex', alignItems: 'center', gap: 12,
                                        padding: '12px 18px', border: 'none', background: 'white',
                                        cursor: 'pointer', textAlign: 'left', borderBottom: '1px solid #f5f5f5',
                                        transition: 'background 0.15s'
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.background = '#f4f7fe'}
                                    onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                                >
                                    <div style={{ position: 'relative' }}>
                                        <Avatar size={42} icon={<UserOutlined />} src={u.avatar} style={{ background: '#0050b3' }} />
                                        <span style={{
                                            position: 'absolute', bottom: 0, right: 0,
                                            width: 9, height: 9, borderRadius: '50%',
                                            background: '#52c41a', border: '2px solid white'
                                        }} />
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontWeight: 700, fontSize: 13, color: '#1b2559', marginBottom: 2 }}>{u.username}</div>
                                        <div style={{ fontSize: 11, color: '#a3aed1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.email}</div>
                                    </div>
                                    {unreadMap[u.id] > 0 && (
                                        <span style={{
                                            background: '#ff4d4f', color: 'white', borderRadius: 10,
                                            padding: '1px 7px', fontSize: 11, fontWeight: 700
                                        }}>{unreadMap[u.id]}</span>
                                    )}
                                    <span style={{ color: '#d9d9d9', fontSize: 14 }}>›</span>
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Chat View */}
                    {viewMode === 'chat' && (
                        <>
                            <div style={{ flex: 1, overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                                {isLoadingHistory && (
                                    <div style={{ textAlign: 'center', color: '#a3aed1', padding: 20 }}>Đang tải...</div>
                                )}
                                {!isLoadingHistory && messages.length === 0 && (
                                    <div style={{ textAlign: 'center', color: '#a3aed1', marginTop: 40 }}>
                                        Chưa có tin nhắn nào với học viên này.
                                    </div>
                                )}
                                {messages.map((msg, i) => (
                                    <MessageBubble
                                        key={msg.id || i}
                                        msg={msg}
                                        currentUserId={user.id}
                                        isLast={msg === lastMsgByAdmin}
                                        onRecall={handleRecall}
                                    />
                                ))}
                                <div ref={bottomRef} />
                            </div>

                            {/* Input */}
                            <div style={{ padding: '10px 14px', borderTop: '1px solid #f0f0f0', background: 'white', flexShrink: 0 }}>
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <input
                                        value={input}
                                        onChange={(e) => setInput(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                        placeholder={`Trả lời ${selectedUser?.username || ''}...`}
                                        style={{
                                            flex: 1, padding: '10px 14px', border: '2px solid #e8eaf0',
                                            borderRadius: 12, fontSize: 14, outline: 'none', fontFamily: 'inherit',
                                        }}
                                        onFocus={(e) => e.target.style.borderColor = '#1890ff'}
                                        onBlur={(e) => e.target.style.borderColor = '#e8eaf0'}
                                    />
                                    <button
                                        onClick={handleSend} disabled={!input.trim()}
                                        style={{
                                            width: 40, height: 40, flexShrink: 0,
                                            background: input.trim() ? 'linear-gradient(135deg, #0050b3, #1890ff)' : '#f0f0f0',
                                            border: 'none', borderRadius: 12,
                                            cursor: input.trim() ? 'pointer' : 'not-allowed',
                                            color: input.trim() ? 'white' : '#ccc',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                                        }}
                                    >
                                        <SendOutlined />
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            ) : (
                <Badge count={totalUnread} offset={[-4, 4]}>
                    <button
                        onClick={() => { setIsOpen(true); fetchConversations(); }}
                        style={{
                            width: 52, height: 52, borderRadius: '50%',
                            background: 'linear-gradient(135deg, #1b2559, #0050b3)',
                            border: 'none', cursor: 'pointer', color: 'white',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: '0 8px 24px rgba(27,37,89,0.35)', transition: 'transform 0.2s'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                        onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                        title="Quản lý hỗ trợ học viên"
                    >
                        <TeamOutlined style={{ fontSize: 22 }} />
                    </button>
                </Badge>
            )}
        </div>
    );
};

// ─────────────────────────────────────────────
//  Root: pick widget by role
// ─────────────────────────────────────────────
const ChatWidget = () => {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    if (!user) return null;
    const isAdmin = (user.role || user.roles || '').toString().includes('ADMIN');
    if (isAdmin) return <AdminChatWidget user={user} />;
    return <UserChatWidget user={user} />;
};

export default ChatWidget;
