/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import Layout from './components/Layout';
import Home from './components/Home';
import Categories from './components/Categories';
import Sell from './components/Sell';
import Messages from './components/Messages';
import Profile from './components/Profile';
import ProductDetails from './components/ProductDetails';
import ChatView from './components/ChatView';
import { Product } from './types';
import { Sparkles, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const [showSuccess, setShowSuccess] = useState(false);

  React.useEffect(() => {
    if (showSuccess) {
      const timer = setTimeout(() => setShowSuccess(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [showSuccess]);

  React.useEffect(() => {
    const handleSetTab = (e: any) => {
      setActiveTab(e.detail);
      setSelectedProduct(null);
      setSelectedChatId(null);
      if (e.detail !== 'home') setSelectedCategoryId(null);
    };
    window.addEventListener('setTab', handleSetTab);
    return () => window.removeEventListener('setTab', handleSetTab);
  }, []);

  const handleProductClick = (product: Product) => {
    setSelectedProduct(product);
  };

  const handleContactSeller = (chatId: string) => {
    setSelectedProduct(null);
    setSelectedChatId(chatId);
    setActiveTab('messages');
  };

  const handleCategoryClick = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setActiveTab('home');
  };

  const renderContent = () => {
    if (selectedProduct) {
      return (
        <ProductDetails 
          product={selectedProduct} 
          onBack={() => setSelectedProduct(null)} 
          onContactSeller={handleContactSeller}
        />
      );
    }

    if (activeTab === 'messages' && selectedChatId) {
      return (
        <ChatView 
          chatId={selectedChatId} 
          onBack={() => setSelectedChatId(null)} 
        />
      );
    }

    switch (activeTab) {
      case 'home':
        return (
          <Home 
            onProductClick={handleProductClick} 
            selectedCategoryId={selectedCategoryId}
            onClearCategory={() => setSelectedCategoryId(null)}
          />
        );
      case 'categories':
        return <Categories onCategoryClick={handleCategoryClick} />;
      case 'sell':
        return <Sell onComplete={() => {
          setActiveTab('home');
          setShowSuccess(true);
        }} />;
      case 'messages':
        return (
          <Messages 
            onChatClick={(id) => setSelectedChatId(id)} 
            onBrowse={() => setActiveTab('home')}
          />
        );
      case 'profile':
        return <Profile />;
      default:
        return <Home onProductClick={handleProductClick} />;
    }
  };

  return (
    <Layout activeTab={activeTab} setActiveTab={(tab) => {
      setActiveTab(tab);
      setSelectedProduct(null);
      setSelectedChatId(null);
      if (tab !== 'home') setSelectedCategoryId(null);
    }}>
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 left-4 right-4 z-50 bg-[#ff4e00] text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                <Sparkles size={18} />
              </div>
              <p className="font-bold">{t('product_listed_success', 'Product listed successfully!')}</p>
            </div>
            <button onClick={() => setShowSuccess(false)} className="p-1 hover:bg-white/10 rounded-full">
              <X size={20} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      {renderContent()}
    </Layout>
  );
}



