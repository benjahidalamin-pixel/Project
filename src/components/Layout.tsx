import React from 'react';
import { Home, Grid, PlusSquare, MessageCircle, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function Layout({ children, activeTab, setActiveTab }: LayoutProps) {
  const { t } = useTranslation();
  const tabs = [
    { id: 'home', icon: Home, label: t('home') },
    { id: 'categories', icon: Grid, label: t('categories') },
    { id: 'sell', icon: PlusSquare, label: t('sell') },
    { id: 'messages', icon: MessageCircle, label: t('messages') },
    { id: 'profile', icon: User, label: t('profile') },
  ];

  return (
    <div className="flex flex-col h-screen bg-[#0a0a0a] text-white overflow-hidden">
      <main className="flex-1 overflow-y-auto pb-20">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="h-full"
        >
          {children}
        </motion.div>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-[#141414] border-t border-white/10 px-4 py-2 flex justify-around items-center z-50">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center gap-1 transition-colors ${
              activeTab === tab.id ? 'text-[#ff4e00]' : 'text-gray-500'
            }`}
          >
            <tab.icon size={24} strokeWidth={activeTab === tab.id ? 2.5 : 2} />
            <span className="text-[10px] font-medium uppercase tracking-wider">{tab.label}</span>
            {activeTab === tab.id && (
              <motion.div
                layoutId="activeTab"
                className="absolute -top-2 w-1 h-1 bg-[#ff4e00] rounded-full"
              />
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}
