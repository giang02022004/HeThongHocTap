import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

class ChatService {
    constructor() {
        this.client = null;
        this._subscriptions = [];
        this._isConnecting = false;
    }

    connect(token, onMessageReceived, onConnected) {
        // Guard: if already active, do not create a duplicate connection
        if (this.client && (this.client.active || this.client.connected)) {
            console.log('[ChatService] Already connected, skipping duplicate connect()');
            return;
        }

        // Guard: prevent concurrent connect() calls (React StrictMode double-invoke)
        if (this._isConnecting) {
            console.log('[ChatService] Connection already in progress, skipping');
            return;
        }
        this._isConnecting = true;

        // Deactivate any stale client first
        if (this.client) {
            try { this.client.deactivate(); } catch (_) {}
            this.client = null;
        }

        const socket = new SockJS(`http://${window.location.hostname}:8080/ws`);
        this.client = new Client({
            webSocketFactory: () => socket,
            connectHeaders: {
                'X-Authorization': token
            },
            debug: () => {}, // suppress verbose STOMP logs
            onConnect: () => {
                this._isConnecting = false;
                console.log('[ChatService] WebSocket connected');
                if (onConnected) onConnected();

                // Subscribe to private messages (user destination)
                const sub = this.client.subscribe('/user/queue/messages', (message) => {
                    onMessageReceived(JSON.parse(message.body));
                });
                this._subscriptions.push(sub);
            },
            onDisconnect: () => {
                this._isConnecting = false;
                console.log('[ChatService] WebSocket disconnected');
            },
            onStompError: (frame) => {
                this._isConnecting = false;
                console.error('[ChatService] STOMP error:', frame.headers['message']);
            }
        });

        this.client.activate();
    }

    subscribeToAdminMessages(onMessageReceived, companyId) {
        if (this.client && this.client.connected) {
            // Company Admin → subscribe only to their company channel
            // Super Admin (companyId null) → subscribe to public admin channel
            const topic = companyId
                ? `/topic/company.${companyId}.messages`
                : '/topic/admin.messages';

            // Check if already subscribed to this topic to avoid duplicates
            const alreadySubscribed = this._subscriptions.some(
                (s) => s.destination === topic
            );
            if (alreadySubscribed) {
                console.log(`[ChatService] Already subscribed to ${topic}`);
                return;
            }
            const sub = this.client.subscribe(topic, (message) => {
                onMessageReceived(JSON.parse(message.body));
            });
            sub.destination = topic; // store for de-dup check
            this._subscriptions.push(sub);
        }
    }

    sendMessage(content, recipientId) {
        if (this.client && this.client.connected) {
            this.client.publish({
                destination: '/app/chat.sendMessage',
                body: JSON.stringify({
                    content: content,
                    recipientId: recipientId || 'admin'
                })
            });
        }
    }

    disconnect() {
        this._subscriptions.forEach((s) => { try { s.unsubscribe(); } catch (_) {} });
        this._subscriptions = [];
        this._isConnecting = false;
        if (this.client) {
            try { this.client.deactivate(); } catch (_) {}
            this.client = null;
        }
    }
}

const chatService = new ChatService();
export default chatService;
