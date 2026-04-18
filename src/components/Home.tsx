import React, { useState, useEffect } from 'react';
import { Search, Heart, MapPin, ArrowLeft, Sparkles, Plus, X, ArrowUpDown, Loader2 } from 'lucide-react';
import { collection, query, orderBy, onSnapshot, db, where, auth, limit } from '../lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useTranslation } from 'react-i18next';
import { Product } from '../types';
import { seedSampleElectronics } from '../lib/seedData';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Skeleton } from './ui/skeleton';
import { motion, AnimatePresence } from 'motion/react';

interface HomeProps {
  onProductClick: (product: Product) => void;
  selectedCategoryId?: string | null;
  onClearCategory?: () => void;
}

export default function Home({ onProductClick, selectedCategoryId, onClearCategory }: HomeProps) {
  const { t } = useTranslation();
  const [user] = useAuthState(auth);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'none' | 'asc' | 'desc'>('none');
  const [limitCount, setLimitCount] = useState(6);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    setLoading(true);
    // Fetch limitCount + 1 to check if there's more
    let q = query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(limitCount + 1));
    
    if (selectedCategoryId) {
      q = query(
        collection(db, 'products'), 
        where('category', '==', selectedCategoryId),
        orderBy('createdAt', 'desc'),
        limit(limitCount + 1)
      );
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const productsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Product[];
      
      if (productsData.length > limitCount) {
        setHasMore(true);
        setProducts(productsData.slice(0, limitCount));
      } else {
        setHasMore(false);
        setProducts(productsData);
      }
      
      setLoading(false);
      setLoadingMore(false);
    }, (error) => {
      console.error('Error fetching products:', error);
      setLoading(false);
      setLoadingMore(false);
    });

    return () => unsubscribe();
  }, [selectedCategoryId, limitCount]);

  const handleLoadMore = () => {
    if (hasMore && !loadingMore) {
      setLoadingMore(true);
      setLimitCount(prev => prev + 6);
    }
  };

  const filteredProducts = products
    .filter(product => {
      const title = product.title || '';
      const description = product.description || '';
      const location = product.location || '';
      
      const matchesSearch = title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesLocation = location.toLowerCase().includes(locationQuery.toLowerCase());
      return matchesSearch && matchesLocation;
    })
    .sort((a, b) => {
      if (sortOrder === 'asc') return a.price - b.price;
      if (sortOrder === 'desc') return b.price - a.price;
      return 0; // Already sorted by createdAt desc in query
    });

  return (
    <div className="p-4 space-y-6 relative min-h-full">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {(selectedCategoryId || searchQuery) && (
            <button 
              onClick={() => {
                if (searchQuery) setSearchQuery('');
                else onClearCategory?.();
              }}
              className="p-2 -ml-2 text-gray-400 hover:text-white"
            >
              <ArrowLeft size={20} />
            </button>
          )}
          <div className="space-y-0.5">
            <h1 className="text-2xl font-bold tracking-tight">
              {searchQuery 
                ? t('search_results', 'Search Results') 
                : selectedCategoryId 
                  ? selectedCategoryId.charAt(0).toUpperCase() + selectedCategoryId.slice(1) 
                  : t('app_name')}
            </h1>
            {user && !selectedCategoryId && !searchQuery && (
              <p className="text-xs text-gray-500 font-medium">{t('welcome')}, {user.displayName?.split(' ')[0]}!</p>
            )}
            {searchQuery && (
              <p className="text-xs text-gray-500 font-medium">{t('found_items', { count: filteredProducts.length, query: searchQuery })}</p>
            )}
          </div>
        </div>
        {!searchQuery && (
          <div className="relative w-10 h-10 rounded-full bg-[#ff4e00]/10 flex items-center justify-center border border-[#ff4e00]/20">
            <Sparkles className="text-[#ff4e00]" size={20} />
          </div>
        )}
      </header>

      {!selectedCategoryId && !searchQuery && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative h-40 rounded-3xl overflow-hidden bg-gradient-to-br from-[#ff4e00] to-[#ff8c00] p-6 flex flex-col justify-center"
        >
          <div className="relative z-10 space-y-1">
            <h2 className="text-xl font-black text-white">{t('hero_title', 'Find what you love')}</h2>
            <p className="text-white/80 text-sm max-w-[200px]">{t('hero_subtitle', 'Browse thousands of unique items from local sellers.')}</p>
          </div>
          <div className="absolute right-[-20px] bottom-[-20px] w-40 h-40 bg-white/10 rounded-full blur-3xl" />
          <div className="absolute left-[-20px] top-[-20px] w-20 h-20 bg-black/10 rounded-full blur-2xl" />
        </motion.div>
      )}

      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
          <input
            type="text"
            placeholder={t('search_placeholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#141414] border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-[#ff4e00]/50 transition-colors"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white p-1"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="relative">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
          <input
            type="text"
            placeholder={t('location_placeholder')}
            value={locationQuery}
            onChange={(e) => setLocationQuery(e.target.value)}
            className="w-full bg-[#141414] border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-[#ff4e00]/50 transition-colors"
          />
          {locationQuery && (
            <button 
              onClick={() => setLocationQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white p-1"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'none' : 'asc')}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap border ${
              sortOrder === 'asc' 
                ? 'bg-[#ff4e00] text-white border-[#ff4e00]' 
                : 'bg-[#141414] text-gray-400 border-white/10 hover:border-white/20'
            }`}
          >
            <ArrowUpDown size={14} className={sortOrder === 'asc' ? 'rotate-180 transition-transform' : ''} />
            {t('price_low_high')}
          </button>
          <button
            onClick={() => setSortOrder(sortOrder === 'desc' ? 'none' : 'desc')}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap border ${
              sortOrder === 'desc' 
                ? 'bg-[#ff4e00] text-white border-[#ff4e00]' 
                : 'bg-[#141414] text-gray-400 border-white/10 hover:border-white/20'
            }`}
          >
            <ArrowUpDown size={14} className={sortOrder === 'desc' ? 'rotate-0 transition-transform' : ''} />
            {t('price_high_low')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-square w-full rounded-2xl bg-[#141414]" />
              <div className="space-y-2 px-1">
                <Skeleton className="h-4 w-3/4 bg-[#141414]" />
                <Skeleton className="h-6 w-1/2 bg-[#141414]" />
                <Skeleton className="h-3 w-1/3 bg-[#141414]" />
              </div>
            </div>
          ))
        ) : filteredProducts.length > 0 ? (
          filteredProducts.map((product, index) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ y: -5 }}
              onClick={() => onProductClick(product)}
            >
              <Card className="bg-[#141414] border-none overflow-hidden rounded-2xl group cursor-pointer shadow-lg shadow-black/20">
                <div className="relative aspect-square bg-[#1a1a1a] flex items-center justify-center">
                  {product.images?.[0] ? (
                    <img
                      src={product.images[0]}
                      alt={product.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center">
                      <div className="w-6 h-6 border-2 border-[#ff4e00] rounded-md" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  {product.createdAt && (new Date().getTime() - (product.createdAt as any).toDate?.().getTime() < 3600000) && (
                    <div className="absolute top-2 left-2 px-2 py-1 bg-[#ff4e00] text-white text-[10px] font-black rounded-md shadow-lg z-10 animate-bounce">
                      {t('new')}
                    </div>
                  )}
                  <button className="absolute top-2 right-2 p-2 rounded-full bg-black/20 backdrop-blur-md text-white/70 hover:text-[#ff4e00] hover:bg-black/40 transition-all">
                    <Heart size={16} />
                  </button>
                </div>
                <CardContent className="p-3 space-y-1">
                  <h3 className="font-bold text-sm line-clamp-1 text-gray-200 group-hover:text-white transition-colors">{product.title}</h3>
                  <div className="flex items-baseline gap-1">
                    <span className="text-[#ff4e00] font-black text-lg">{product.price.toLocaleString()} {t('currency_symbol')}</span>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-gray-500 font-medium">
                    <MapPin size={10} />
                    <span className="truncate">{product.location}</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))
        ) : (
          <div className="col-span-2 py-20 text-center space-y-6">
            <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mx-auto border-2 border-dashed border-white/10">
              <Plus className="text-gray-600" size={40} />
            </div>
            <div className="space-y-2">
              <p className="text-gray-200 font-bold text-lg">{t('no_products')}</p>
              <p className="text-gray-500 text-sm max-w-[200px] mx-auto">
                {selectedCategoryId 
                  ? t('be_first_category', { category: selectedCategoryId }) 
                  : t('marketplace_empty', 'The marketplace is empty. Start by listing your first item!')}
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <button 
                onClick={() => window.dispatchEvent(new CustomEvent('setTab', { detail: 'sell' }))}
                className="px-8 py-3 bg-[#ff4e00] text-white font-bold rounded-2xl shadow-lg shadow-[#ff4e00]/20 hover:scale-105 transition-transform"
              >
                {t('list_item')}
              </button>
              {user && (
                <button 
                  onClick={async () => {
                    try {
                      await seedSampleElectronics(user.uid);
                      alert(t('review_success', 'Sample data added!'));
                    } catch (e) {
                      alert('Error seeding data');
                    }
                  }}
                  className="px-8 py-3 bg-white/5 text-gray-400 font-bold rounded-2xl hover:bg-white/10 transition-colors text-sm"
                >
                  {t('add_sample')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {hasMore && filteredProducts.length > 0 && (
        <div className="flex justify-center py-8">
          <Button
            onClick={handleLoadMore}
            disabled={loadingMore}
            variant="outline"
            className="rounded-full border-white/10 px-8 h-12 text-sm font-bold hover:bg-white/5 transition-all flex items-center gap-2"
          >
            {loadingMore ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                {t('loading_more')}
              </>
            ) : (
              t('load_more')
            )}
          </Button>
        </div>
      )}

      <motion.button
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => window.dispatchEvent(new CustomEvent('setTab', { detail: 'sell' }))}
        className="fixed bottom-24 right-6 w-14 h-14 bg-[#ff4e00] text-white rounded-full shadow-2xl shadow-[#ff4e00]/40 flex items-center justify-center z-40 border-4 border-[#0a0a0a]"
      >
        <Plus size={28} strokeWidth={3} />
      </motion.button>
    </div>
  );
}

