import React, { useState, useRef } from 'react';
import { Camera, X, Loader2 } from 'lucide-react';
import { auth, db, collection, addDoc, serverTimestamp, getStorageInstance, ref, uploadBytes, getDownloadURL } from '../lib/firebase';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';

export default function Sell({ onComplete }: { onComplete: () => void }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    if (images.length + files.length > 6) {
      alert('You can only upload up to 6 images');
      return;
    }

    const newImages = [...images, ...files];
    setImages(newImages);

    const newPreviews = files.map(file => URL.createObjectURL(file));
    setPreviews([...previews, ...newPreviews]);
  };

  const removeImage = (index: number) => {
    const newImages = [...images];
    newImages.splice(index, 1);
    setImages(newImages);

    const newPreviews = [...previews];
    URL.revokeObjectURL(newPreviews[index]);
    newPreviews.splice(index, 1);
    setPreviews(newPreviews);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return alert('Please login first');
    if (images.length === 0) return alert('Please add at least one photo');
    
    const storage = await getStorageInstance();
    if (!storage) {
      alert('Firebase Storage is not enabled. Please enable it in the Firebase Console to upload images.');
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // Upload images to Firebase Storage
      const imageUrls = await Promise.all(
        images.map(async (file) => {
          const storageRef = ref(storage, `products/${auth.currentUser?.uid}/${Date.now()}-${file.name}`);
          const snapshot = await uploadBytes(storageRef, file);
          return await getDownloadURL(snapshot.ref);
        })
      );

      await addDoc(collection(db, 'products'), {
        title,
        description,
        price: parseFloat(price),
        category,
        location,
        sellerId: auth.currentUser.uid,
        sellerName: auth.currentUser.displayName || 'Anonymous',
        createdAt: serverTimestamp(),
        favoritesCount: 0,
        images: imageUrls
      });
      onComplete();
    } catch (error) {
      console.error('Error adding product:', error);
      alert('Failed to post listing. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">{t('list_item')}</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('photos', 'Photos')} ({images.length}/6)</label>
          <div className="grid grid-cols-3 gap-3">
            <AnimatePresence>
              {previews.map((preview, index) => (
                <motion.div
                  key={preview}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="relative aspect-square rounded-2xl overflow-hidden bg-[#141414] border border-white/10"
                >
                  <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                  >
                    <X size={14} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
            
            {images.length < 6 && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="aspect-square rounded-2xl bg-[#141414] border-2 border-dashed border-white/10 flex flex-col items-center justify-center gap-2 text-gray-500 hover:text-gray-300 hover:border-white/20 transition-all"
              >
                <Camera size={24} />
                <span className="text-[10px] font-medium">{t('add_photo', 'Add Photo')}</span>
              </button>
            )}
          </div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageChange}
            className="hidden"
            accept="image/*"
            multiple
          />
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('title', 'Title')}</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('title_placeholder', "What are you selling?")}
              className="bg-[#141414] border-white/10 rounded-xl h-12 focus:ring-[#ff4e00]"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('description')}</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('description_placeholder', "Describe your item in detail...")}
              className="bg-[#141414] border-white/10 rounded-xl min-h-[120px] focus:ring-[#ff4e00]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('price')} ({t('currency_symbol')})</label>
              <Input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0"
                className="bg-[#141414] border-white/10 rounded-xl h-12 focus:ring-[#ff4e00]"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('category', 'Category')}</label>
              <Select onValueChange={setCategory} required>
                <SelectTrigger className="bg-[#141414] border-white/10 rounded-xl h-12">
                  <SelectValue placeholder={t('select', 'Select')} />
                </SelectTrigger>
                <SelectContent className="bg-[#1a1a1a] border-white/10 text-white">
                  <SelectItem value="electronics">{t('categories_electronics', 'Electronics')}</SelectItem>
                  <SelectItem value="fashion">{t('categories_fashion', 'Fashion')}</SelectItem>
                  <SelectItem value="home">{t('categories_home', 'Home & Garden')}</SelectItem>
                  <SelectItem value="vehicles">{t('categories_vehicles', 'Vehicles')}</SelectItem>
                  <SelectItem value="sports">{t('categories_sports', 'Sports')}</SelectItem>
                  <SelectItem value="books">{t('categories_books', 'Books')}</SelectItem>
                  <SelectItem value="toys">{t('categories_toys', 'Toys & Games')}</SelectItem>
                  <SelectItem value="services">{t('categories_services', 'Services')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('location')}</label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t('location_placeholder_sell', "e.g. Almaty")}
              className="bg-[#141414] border-white/10 rounded-xl h-12 focus:ring-[#ff4e00]"
              required
            />
          </div>
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="w-full h-14 bg-[#ff4e00] hover:bg-[#ff4e00]/90 text-white font-bold rounded-2xl shadow-lg shadow-[#ff4e00]/20 transition-all disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              {t('posting', 'Posting...')}
            </>
          ) : t('post_listing', 'Post Listing')}
        </Button>
      </form>
    </div>
  );
}
