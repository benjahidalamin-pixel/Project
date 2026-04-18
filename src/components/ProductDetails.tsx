import React, { useState, useEffect } from 'react';
import { ArrowLeft, MapPin, User, MessageCircle, Heart, Share2, ChevronLeft, ChevronRight, X, Star, Send } from 'lucide-react';
import { Product } from '../types';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Skeleton } from './ui/skeleton';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db, collection, addDoc, serverTimestamp, query, where, getDocs, orderBy, onSnapshot } from '../lib/firebase';

interface Review {
  id: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: any;
}

interface ProductDetailsProps {
  product: Product;
  onBack: () => void;
  onContactSeller: (chatId: string) => void;
}

export default function ProductDetails({ product, onBack, onContactSeller }: ProductDetailsProps) {
  const { t } = useTranslation();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [newRating, setNewRating] = useState(0);
  const [newComment, setNewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const images = product.images?.length > 0 ? product.images : [];

  useEffect(() => {
    if (!product.id) return;

    const q = query(
      collection(db, 'products', product.id, 'reviews'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reviewsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Review[];
      setReviews(reviewsData);
      setLoadingReviews(false);
    }, (error) => {
      console.error('Error fetching reviews:', error);
      setLoadingReviews(false);
    });

    return () => unsubscribe();
  }, [product.id]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) {
      alert(t('signin_required', 'Please sign in to leave a review'));
      return;
    }
    if (newRating === 0) {
      alert(t('rating_required'));
      return;
    }

    setSubmittingReview(true);
    try {
      await addDoc(collection(db, 'products', product.id, 'reviews'), {
        userId: auth.currentUser.uid,
        userName: auth.currentUser.displayName || 'Anonymous',
        rating: newRating,
        comment: newComment,
        createdAt: serverTimestamp()
      });
      setNewRating(0);
      setNewComment('');
      alert(t('review_success'));
    } catch (error) {
      console.error('Error submitting review:', error);
      alert(t('review_failed', 'Failed to submit review. Please try again.'));
    } finally {
      setSubmittingReview(false);
    }
  };

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((acc, curr) => acc + curr.rating, 0) / reviews.length).toFixed(1)
    : 0;

  const handleContactSeller = async () => {
    if (!auth.currentUser) {
      alert('Please sign in to contact the seller');
      return;
    }

    if (auth.currentUser.uid === product.sellerId) {
      alert("You can't chat with yourself!");
      return;
    }

    try {
      // Check if chat already exists
      const chatsRef = collection(db, 'chats');
      const q = query(
        chatsRef,
        where('productId', '==', product.id),
        where('participants', 'array-contains', auth.currentUser.uid)
      );
      
      const querySnapshot = await getDocs(q);
      let chatId = '';

      if (!querySnapshot.empty) {
        // Find the chat that also has the seller
        const existingChat = querySnapshot.docs.find(doc => 
          (doc.data().participants as string[]).includes(product.sellerId)
        );
        if (existingChat) {
          chatId = existingChat.id;
        }
      }

      if (!chatId) {
        // Create new chat
        const newChat = await addDoc(collection(db, 'chats'), {
          participants: [auth.currentUser.uid, product.sellerId],
          productId: product.id,
          productTitle: product.title,
          lastMessage: 'Started a conversation',
          updatedAt: serverTimestamp(),
          otherParticipantName: product.sellerName // Simplified for demo
        });
        chatId = newChat.id;
      }

      onContactSeller(chatId);
    } catch (error) {
      console.error('Error initiating chat:', error);
    }
  };

  const nextImage = () => {
    setImageLoading(true);
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setImageLoading(true);
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <div className="bg-[#0a0a0a] min-h-screen pb-24 relative">
      {/* Full Screen Image Preview */}
      <AnimatePresence>
        {isFullScreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center"
          >
            <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10 bg-gradient-to-b from-black/60 to-transparent">
              <span className="text-white font-medium">{currentImageIndex + 1} / {images.length}</span>
              <button 
                onClick={() => setIsFullScreen(false)}
                className="p-2 rounded-full bg-white/10 backdrop-blur-md text-white hover:bg-white/20 transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="relative w-full h-full flex items-center justify-center">
              <AnimatePresence initial={false} mode="wait">
                <motion.img
                  key={currentImageIndex}
                  src={images[currentImageIndex]}
                  alt={`${product.title} - Full`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  onDragEnd={(_, info) => {
                    if (info.offset.x > 50) prevImage();
                    else if (info.offset.x < -50) nextImage();
                  }}
                  className="max-w-full max-h-full object-contain"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
              </AnimatePresence>

              {images.length > 1 && (
                <>
                  <button 
                    onClick={prevImage}
                    className="absolute left-4 p-3 rounded-full bg-white/5 backdrop-blur-sm text-white hover:bg-white/10 transition-colors"
                  >
                    <ChevronLeft size={32} />
                  </button>
                  <button 
                    onClick={nextImage}
                    className="absolute right-4 p-3 rounded-full bg-white/5 backdrop-blur-sm text-white hover:bg-white/10 transition-colors"
                  >
                    <ChevronRight size={32} />
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="fixed top-0 left-0 right-0 z-50 p-4 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent">
        <button 
          onClick={onBack}
          className="p-2 rounded-full bg-black/40 backdrop-blur-md text-white border border-white/10"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex gap-2">
          <button className="p-2 rounded-full bg-black/40 backdrop-blur-md text-white border border-white/10">
            <Share2 size={20} />
          </button>
          <button className="p-2 rounded-full bg-black/40 backdrop-blur-md text-white border border-white/10">
            <Heart size={20} />
          </button>
        </div>
      </div>

      {/* Image Gallery Carousel */}
      <div className="relative aspect-[4/5] bg-[#141414] overflow-hidden">
        {images.length > 0 ? (
          <>
            {imageLoading && (
              <Skeleton className="absolute inset-0 z-10 bg-[#141414]" />
            )}
            <AnimatePresence initial={false} mode="wait">
              <motion.img
                key={currentImageIndex}
                src={images[currentImageIndex]}
                alt={`${product.title} - ${currentImageIndex + 1}`}
                initial={{ opacity: 0, x: 100 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -100 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={(_, info) => {
                  if (info.offset.x > 50) prevImage();
                  else if (info.offset.x < -50) nextImage();
                }}
                onLoad={() => setImageLoading(false)}
                onClick={() => setIsFullScreen(true)}
                className={`w-full h-full object-cover cursor-zoom-in active:cursor-grabbing transition-opacity duration-300 ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
                referrerPolicy="no-referrer"
                loading="lazy"
              />
            </AnimatePresence>

            {images.length > 1 && (
              <>
                <button 
                  onClick={prevImage}
                  className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/20 backdrop-blur-sm text-white hover:bg-black/40 transition-colors"
                >
                  <ChevronLeft size={24} />
                </button>
                <button 
                  onClick={nextImage}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/20 backdrop-blur-sm text-white hover:bg-black/40 transition-colors"
                >
                  <ChevronRight size={24} />
                </button>
                
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 px-3 py-1.5 rounded-full bg-black/20 backdrop-blur-md">
                  {images.map((_, index) => (
                    <div 
                      key={index}
                      className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                        index === currentImageIndex ? 'bg-[#ff4e00] w-4' : 'bg-white/40'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
             <div className="w-20 h-20 border-4 border-[#ff4e00] rounded-3xl rotate-12 opacity-20" />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-6 space-y-6">
        <div className="space-y-2">
          <div className="flex items-start justify-between">
            <h1 className="text-2xl font-bold leading-tight">{product.title}</h1>
            <span className="text-2xl font-black text-[#ff4e00]">{product.price.toLocaleString()} {t('currency_symbol')}</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-400">
            <div className="flex items-center gap-1">
              <MapPin size={14} />
              <span>{product.location}</span>
            </div>
            <span>•</span>
            <span>2 days ago</span>
          </div>
        </div>

        <div className="h-px bg-white/10" />

        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500">{t('description')}</h3>
          <p className="text-gray-300 leading-relaxed">
            {product.description}
          </p>
        </div>

        <div className="h-px bg-white/10" />

        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500">{t('seller_info')}</h3>
          <div className="flex items-center justify-between p-4 bg-[#141414] rounded-2xl border border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#ff4e00]/20 flex items-center justify-center text-[#ff4e00]">
                <User size={24} />
              </div>
              <div>
                <div className="font-bold">{product.sellerName}</div>
                <div className="text-xs text-gray-500">{t('member_since')} 2024</div>
              </div>
            </div>
            <Button variant="outline" className="rounded-full border-white/10 text-xs h-8">
              {t('view_profile')}
            </Button>
          </div>
        </div>

        <div className="h-px bg-white/10" />

        {/* Reviews Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500">{t('reviews')}</h3>
            {reviews.length > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-1 bg-[#ff4e00]/10 rounded-full border border-[#ff4e00]/20">
                <Star size={14} className="fill-[#ff4e00] text-[#ff4e00]" />
                <span className="text-sm font-bold text-[#ff4e00]">{averageRating}</span>
                <span className="text-[10px] text-gray-500 font-medium">({reviews.length})</span>
              </div>
            )}
          </div>

          {/* Review Form */}
          {auth.currentUser && (
            <form onSubmit={handleReviewSubmit} className="space-y-4 p-4 bg-[#141414] rounded-2xl border border-white/5">
              <div className="space-y-2">
                <p className="text-xs font-bold text-gray-400">{t('write_review')}</p>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewRating(star)}
                      className="p-1 transition-transform active:scale-90"
                    >
                      <Star 
                        size={24} 
                        className={star <= newRating ? 'fill-[#ff4e00] text-[#ff4e00]' : 'text-gray-600'} 
                      />
                    </button>
                  ))}
                </div>
              </div>
              <Textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder={t('review_placeholder')}
                className="bg-[#0a0a0a] border-white/10 rounded-xl min-h-[80px] text-sm focus:ring-[#ff4e00]"
              />
              <Button 
                type="submit" 
                disabled={submittingReview}
                className="w-full bg-[#ff4e00] hover:bg-[#ff4e00]/90 text-white font-bold rounded-xl h-10 text-xs"
              >
                {submittingReview ? t('submitting', 'Submitting...') : t('submit_review')}
              </Button>
            </form>
          )}

          {/* Reviews List */}
          <div className="space-y-4">
            {loadingReviews ? (
              Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-1/4 bg-[#141414]" />
                  <Skeleton className="h-12 w-full bg-[#141414]" />
                </div>
              ))
            ) : reviews.length > 0 ? (
              reviews.map((review) => (
                <div key={review.id} className="space-y-2 p-4 bg-[#141414]/50 rounded-2xl border border-white/5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-gray-800 flex items-center justify-center">
                        <User size={12} className="text-gray-400" />
                      </div>
                      <span className="text-xs font-bold text-gray-300">{review.userName}</span>
                    </div>
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star 
                          key={star} 
                          size={10} 
                          className={star <= review.rating ? 'fill-[#ff4e00] text-[#ff4e00]' : 'text-gray-700'} 
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-gray-400 leading-relaxed">{review.comment}</p>
                </div>
              ))
            ) : (
              <div className="py-10 text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mx-auto">
                  <Star className="text-gray-700" size={24} />
                </div>
                <p className="text-gray-500 text-xs">{t('no_reviews')}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer Action */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-black/80 backdrop-blur-xl border-t border-white/10 z-50">
        <Button 
          onClick={handleContactSeller}
          className="w-full h-14 bg-[#ff4e00] hover:bg-[#ff4e00]/90 text-white font-bold rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-[#ff4e00]/20"
        >
          <MessageCircle size={20} />
          {t('contact_seller')}
        </Button>
      </div>
    </div>
  );
}
