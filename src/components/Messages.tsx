import React, { useState, useEffect } from 'react';
import { auth, db, collection, query, where, orderBy, onSnapshot } from '../lib/firebase';
import { Chat } from '../types';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { MessageCircle } from 'lucide-react';
import { Button } from './ui/button';
import { formatDistanceToNow } from 'date-fns';
import { enUS, ru, kk } from 'date-fns/locale';

interface MessagesProps {
  onChatClick: (chatId: string) => void;
  onBrowse: () => void;
}

export default function Messages({ onChatClick, onBrowse }: MessagesProps) {
  const { t, i18n } = useTranslation();
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);

  const getLocale = () => {
    switch (i18n.language) {
      case 'kk': return kk;
      case 'ru': return ru;
      default: return enUS;
    }
  };

  const formatTime = (timestamp: any) => {
    if (!timestamp) return '';
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      return formatDistanceToNow(date, { addSuffix: true, locale: getLocale() });
    } catch (e) {
      return '';
    }
  };

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', auth.currentUser.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Chat[];
      setChats(chatsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (!auth.currentUser) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-gray-600 rounded-md" />
        </div>
        <h2 className="text-xl font-bold">{t('signin_to_see_messages', 'Sign in to see messages')}</h2>
        <p className="text-gray-500 text-sm">{t('signin_messages_desc', 'You need to be logged in to chat with buyers and sellers.')}</p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">{t('messages')}</h1>

      <div className="space-y-2">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 bg-[#141414] rounded-2xl animate-pulse" />
          ))
        ) : chats.length > 0 ? (
          chats.map((chat, index) => (
            <motion.button
              key={chat.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => onChatClick(chat.id)}
              className="w-full flex items-center gap-4 p-4 bg-[#141414] rounded-2xl border border-white/5 hover:border-white/10 transition-all text-left group"
            >
              <Avatar className="w-12 h-12 border border-white/10">
                <AvatarImage src="" />
                <AvatarFallback className="bg-[#ff4e00]/20 text-[#ff4e00] font-bold">
                  {chat.otherParticipantName?.[0] || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-200">{chat.otherParticipantName || t('user', 'User')}</span>
                  <span className="text-[10px] text-gray-500">{formatTime(chat.updatedAt)}</span>
                </div>
                <div className="text-xs text-[#ff4e00] font-medium truncate">{chat.productTitle}</div>
                <div className="text-sm text-gray-500 truncate line-clamp-1">{chat.lastMessage}</div>
              </div>
            </motion.button>
          ))
        ) : (
          <div className="py-20 text-center space-y-6">
            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto">
              <MessageCircle className="text-gray-600" size={32} />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold">{t('no_messages_yet', 'No messages yet')}</h2>
              <p className="text-gray-500 text-sm max-w-[240px] mx-auto">
                {t('no_messages_desc', 'Start a conversation by contacting a seller from the home feed.')}
              </p>
            </div>
            <Button 
              onClick={onBrowse}
              className="bg-[#ff4e00] hover:bg-[#ff4e00]/90 text-white rounded-full px-8"
            >
              {t('browse_products', 'Browse Products')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
