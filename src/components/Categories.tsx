import React from 'react';
import { Smartphone, Shirt, Home, Car, Activity, Book, Gamepad, Briefcase, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

const categories = [
  { id: 'electronics', name: 'Electronics', icon: Smartphone, color: 'text-blue-400', bg: 'bg-blue-400/10' },
  { id: 'fashion', name: 'Fashion', icon: Shirt, color: 'text-pink-400', bg: 'bg-pink-400/10' },
  { id: 'home', name: 'Home & Garden', icon: Home, color: 'text-green-400', bg: 'bg-green-400/10' },
  { id: 'vehicles', name: 'Vehicles', icon: Car, color: 'text-orange-400', bg: 'bg-orange-400/10' },
  { id: 'sports', name: 'Sports', icon: Activity, color: 'text-purple-400', bg: 'bg-purple-400/10' },
  { id: 'books', name: 'Books', icon: Book, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
  { id: 'toys', name: 'Toys & Games', icon: Gamepad, color: 'text-red-400', bg: 'bg-red-400/10' },
  { id: 'services', name: 'Services', icon: Briefcase, color: 'text-cyan-400', bg: 'bg-cyan-400/10' },
];

interface CategoriesProps {
  onCategoryClick: (categoryId: string) => void;
}

export default function Categories({ onCategoryClick }: CategoriesProps) {
  const { t } = useTranslation();
  return (
    <div className="p-4 space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">{t('categories')}</h1>

      <div className="space-y-3">
        {categories.map((category, index) => (
          <motion.button
            key={category.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => onCategoryClick(category.id)}
            className="w-full flex items-center justify-between p-4 bg-[#141414] rounded-2xl border border-white/5 hover:border-white/10 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl ${category.bg} flex items-center justify-center transition-transform group-hover:scale-110`}>
                <category.icon className={category.color} size={24} />
              </div>
              <span className="font-medium text-gray-200">{t(`categories_${category.id}`, category.name)}</span>
            </div>
            <ChevronRight className="text-gray-600 group-hover:text-gray-400 transition-colors" size={20} />
          </motion.button>
        ))}
      </div>
    </div>
  );
}
