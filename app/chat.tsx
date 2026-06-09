import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  SafeAreaView
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '../utils/safe-storage';
import { ArrowLeft, Send, MessageSquare, Clock, ShieldCheck } from 'lucide-react-native';

interface Message {
  id: string;
  orderId: string;
  senderId: string;
  senderRole: string;
  recipientRole: string;
  message: string;
  createdAt: string;
  senderName?: string;
}

export default function ChatScreen() {
  const router = useRouter();
  const { orderId } = useLocalSearchParams<{ orderId: string }>();

  const [messages, setMessages] = React.useState<Message[]>([]);
  const [inputText, setInputText] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(true);
  const [isSending, setIsSending] = React.useState(false);
  const [token, setToken] = React.useState<string | null>(null);

  const socketRef = React.useRef<any>(null);
  const flatListRef = React.useRef<FlatList>(null);

  const quickReplies = [
    'I have arrived at the gate. 🚴',
    'I am nearby your location! 📍',
    'Stuck in traffic, reaching soon! 🚦',
    'Please share the OTP when I arrive. 🔑'
  ];

  const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://api.foyerbasic.com/api';

  React.useEffect(() => {
    if (!orderId) return;

    const initChat = async () => {
      try {
        const storedToken = await AsyncStorage.getItem('deliveryToken');
        if (!storedToken) {
          router.replace('/login');
          return;
        }
        setToken(storedToken);

        // 1. Fetch History
        const historyRes = await fetch(`${API_URL}/chat/history/${orderId}`, {
          headers: {
            'Authorization': `Bearer ${storedToken}`
          }
        });
        if (historyRes.ok) {
          const historyData = await historyRes.json();
          // Filter to only show messages between Rider (driver) and Customer (consumer)
          const filtered = historyData.filter((m: Message) => 
            (m.senderRole === 'driver' && m.recipientRole === 'consumer') ||
            (m.senderRole === 'consumer' && m.recipientRole === 'driver')
          );
          setMessages(filtered);
        }

        // 2. Mark read
        await fetch(`${API_URL}/chat/read/${orderId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${storedToken}`
          },
          body: JSON.stringify({ role: 'driver' })
        });
      } catch (err) {
        console.error('Failed to init Rider chat:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initChat();

    // 3. Connect Live Socket
    try {
      const io = require('socket.io-client');
      const socketUrl = API_URL.replace('/api', '');
      const socket = io(socketUrl, {
        transports: ['websocket']
      });

      socketRef.current = socket;

      socket.on('connect', () => {
        console.log('⚡ [Socket Rider Chat] Connected successfully!');
        socket.emit('join_order_chat', { orderId, role: 'driver' });
      });

      socket.on('receive_chat_message', (newMessage: Message) => {
        if (
          newMessage.orderId === orderId &&
          ((newMessage.senderRole === 'driver' && newMessage.recipientRole === 'consumer') ||
           (newMessage.senderRole === 'consumer' && newMessage.recipientRole === 'driver'))
        ) {
          setMessages((prev) => [...prev, newMessage]);
        }
      });
    } catch (e) {
      console.error('Socket connect error:', e);
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [orderId]);

  React.useEffect(() => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 200);
  }, [messages]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isSending) return;
    setIsSending(true);

    const payload = {
      orderId,
      senderId: 'rider-alex-892',
      senderRole: 'driver',
      recipientRole: 'consumer',
      message: text.trim()
    };

    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('send_chat_message', payload);
      setInputText('');
      setIsSending(false);
    } else {
      try {
        const response = await fetch(`${API_URL}/chat/send`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
        if (response.ok) {
          const newMessage = await response.json();
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMessage.id)) return prev;
            return [...prev, newMessage];
          });
          setInputText('');
        }
      } catch (err) {
        console.error('REST fallback send error:', err);
      } finally {
        setIsSending(false);
      }
    }
  };

  const renderItem = ({ item }: { item: Message }) => {
    const isMe = item.senderRole === 'driver';
    return (
      <View style={[styles.messageRow, isMe ? styles.messageRowRight : styles.messageRowLeft]}>
        <View style={[
          styles.messageBubble,
          isMe ? styles.bubbleRight : styles.bubbleLeft
        ]}>
          {!isMe && <Text style={styles.senderLabel}>Customer</Text>}
          <Text style={[styles.messageText, isMe ? styles.textRight : styles.textLeft]}>
            {item.message}
          </Text>
          <Text style={[styles.messageTime, isMe ? styles.timeRight : styles.timeLeft]}>
            {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 44 : 0}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft color="#1E293B" size={24} />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Chat with Customer 🧑‍💼</Text>
            <View style={styles.subtitleRow}>
              <Clock size={12} color="#64748B" />
              <Text style={styles.headerSubtitle}>Order ID: {orderId}</Text>
            </View>
          </View>
          <View style={styles.secureBadge}>
            <ShieldCheck size={16} color="#059669" />
            <Text style={styles.secureText}>Secured</Text>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#0EA5E9" />
            <Text style={styles.loadingText}>Connecting to customer...</Text>
          </View>
        ) : (
          <View style={{ flex: 1, backgroundColor: '#FAFAFA' }}>
            <FlatList
              ref={flatListRef}
              data={messages}
              renderItem={renderItem}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <MessageSquare size={48} color="#CBD5E1" style={{ marginBottom: 10 }} />
                  <Text style={styles.emptyTitle}>Start conversation</Text>
                  <Text style={styles.emptySubtitle}>
                    Send a quick reply to coordinate the delivery location!
                  </Text>
                </View>
              }
            />

            {/* Quick replies bar */}
            {messages.length === 0 && (
              <View style={styles.quickRepliesContainer}>
                <FlatList
                  data={quickReplies}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  renderItem={({ item }) => (
                    <TouchableOpacity style={styles.quickReplyBadge} onPress={() => handleSendMessage(item)}>
                      <Text style={styles.quickReplyText}>{item}</Text>
                    </TouchableOpacity>
                  )}
                  keyExtractor={(item) => item}
                  contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
                />
              </View>
            )}

            <View style={styles.inputBar}>
              <TextInput
                style={styles.textInput}
                placeholder="Type a message to customer..."
                placeholderTextColor="#94A3B8"
                value={inputText}
                onChangeText={setInputText}
                multiline={true}
              />
              <TouchableOpacity
                style={[styles.sendButton, !inputText.trim() && { opacity: 0.5 }]}
                onPress={() => handleSendMessage(inputText)}
                disabled={!inputText.trim() || isSending}
              >
                <Send color="#FFF" size={18} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#FFF'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFF'
  },
  backButton: {
    padding: 4,
    marginRight: 10
  },
  headerTitleContainer: {
    flex: 1
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A'
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 4
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500'
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(5, 150, 105, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4
  },
  secureText: {
    fontSize: 10,
    color: '#059669',
    fontWeight: '600'
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAFA'
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#64748B'
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 12
  },
  messageRow: {
    flexDirection: 'row',
    width: '100%'
  },
  messageRowRight: {
    justifyContent: 'flex-end'
  },
  messageRowLeft: {
    justifyContent: 'flex-start'
  },
  messageBubble: {
    maxWidth: '80%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16
  },
  bubbleRight: {
    backgroundColor: '#0EA5E9',
    borderBottomRightRadius: 2
  },
  bubbleLeft: {
    backgroundColor: '#E2E8F0',
    borderBottomLeftRadius: 2
  },
  senderLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 4,
    textTransform: 'uppercase'
  },
  messageText: {
    fontSize: 14,
    lineHeight: 18
  },
  textRight: {
    color: '#FFF'
  },
  textLeft: {
    color: '#0F172A'
  },
  messageTime: {
    fontSize: 9,
    marginTop: 4,
    alignSelf: 'flex-end'
  },
  timeRight: {
    color: 'rgba(255, 255, 255, 0.7)'
  },
  timeLeft: {
    color: '#64748B'
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 32
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 18
  },
  quickRepliesContainer: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#FAFAFA'
  },
  quickReplyBadge: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  quickReplyText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500'
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#FFF',
    gap: 12
  },
  textInput: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    fontSize: 14,
    color: '#0F172A',
    maxHeight: 100
  },
  sendButton: {
    backgroundColor: '#0EA5E9',
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
