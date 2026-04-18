import React, { useState, useEffect } from 'react';
import { auth, signInWithPopup, googleProvider, signOut, updateProfile, db, doc, updateDoc, setDoc, getDoc, onSnapshot, query, collection, where, orderBy } from '../lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from './ui/dialog';
import { Settings, Package, ShoppingBag, Heart, LogOut, ChevronRight, Edit3, Loader2, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Product, UserProfile } from '../types';
import { seedSampleElectronics } from '../lib/seedData';
import { Skeleton } from './ui/skeleton';

export default function Profile() {
  const { t, i18n } = useTranslation();
  const [user] = useAuthState(auth);
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userProducts, setUserProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '');
      setPhotoURL(user.photoURL || '');

      // Fetch user profile stats
      const profileUnsubscribe = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
        if (docSnap.exists()) {
          setUserProfile(docSnap.data() as UserProfile);
        }
      });

      // Fetch user products
      const productsQuery = query(
        collection(db, 'products'),
        where('sellerId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
      const productsUnsubscribe = onSnapshot(productsQuery, (snapshot) => {
        const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Product[];
        setUserProducts(products);
        setLoadingProducts(false);
      }, (error) => {
        console.error('Error fetching user products:', error);
        setLoadingProducts(false);
      });

      return () => {
        profileUnsubscribe();
        productsUnsubscribe();
      };
    }
  }, [user]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  const handleLogout = () => signOut(auth);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      // Update Firebase Auth Profile
      await updateProfile(user, {
        displayName: displayName,
        photoURL: photoURL
      });

      // Update Firestore UserProfile
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);
      
      const userData = {
        uid: user.uid,
        displayName: displayName,
        email: user.email || '',
        photoURL: photoURL,
        updatedAt: new Date().toISOString()
      };

      if (userSnap.exists()) {
        await updateDoc(userRef, userData);
      } else {
        await setDoc(userRef, {
          ...userData,
          listingsCount: 0,
          purchasesCount: 0,
          favoritesCount: 0,
          createdAt: new Date().toISOString()
        });
      }

      setIsEditing(false);
    } catch (error) {
      console.error('Error updating profile:', error);
      alert('Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSeedData = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedSampleElectronics(user.uid);
      alert('Sample electronics added to your listings!');
    } catch (error) {
      console.error('Seeding error:', error);
      alert('Failed to add sample data.');
    } finally {
      setSeeding(false);
    }
  };

  if (!user) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-6">
        <div className="w-24 h-24 rounded-full bg-[#ff4e00]/10 flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-[#ff4e00] rounded-2xl rotate-12" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold">Welcome to Satyp AL</h2>
          <p className="text-gray-500 text-sm max-w-[240px]">Sign in to manage your listings, track orders, and save your favorites.</p>
        </div>
        <Button 
          onClick={handleLogin}
          className="w-full h-14 bg-white text-black hover:bg-gray-200 font-bold rounded-2xl transition-all"
        >
          Sign in with Google
        </Button>
      </div>
    );
  }

  const stats = [
    { label: t('my_listings'), value: userProducts.length.toString(), icon: Package },
    { label: t('purchases', 'Purchases'), value: userProfile?.purchasesCount?.toString() || '0', icon: ShoppingBag },
    { label: t('favorites', 'Favorites'), value: userProfile?.favoritesCount?.toString() || '0', icon: Heart },
  ];

  return (
    <div className="space-y-8 pb-8">
      <div className="p-6 pt-12 flex flex-col items-center text-center space-y-4 bg-gradient-to-b from-[#ff4e00]/10 to-transparent">
        <div className="relative">
          <Avatar className="w-24 h-24 border-4 border-[#141414] shadow-2xl">
            <AvatarImage src={user.photoURL || ''} />
            <AvatarFallback className="bg-[#ff4e00] text-white text-2xl font-bold">
              {user.displayName?.[0] || 'U'}
            </AvatarFallback>
          </Avatar>
          <Dialog open={isEditing} onOpenChange={setIsEditing}>
            <DialogTrigger
              render={
                <button className="absolute bottom-0 right-0 p-2 bg-[#ff4e00] rounded-full border-2 border-[#141414] text-white shadow-lg hover:bg-[#ff4e00]/90 transition-colors">
                  <Edit3 size={14} />
                </button>
              }
            />
            <DialogContent className="bg-[#141414] border-white/10 text-white sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Edit Profile</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleUpdateProfile} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-gray-400">Display Name</Label>
                  <Input
                    id="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="bg-[#0a0a0a] border-white/10 focus:ring-[#ff4e00]"
                    placeholder="Your name"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="photo" className="text-gray-400">Photo URL</Label>
                  <Input
                    id="photo"
                    value={photoURL}
                    onChange={(e) => setPhotoURL(e.target.value)}
                    className="bg-[#0a0a0a] border-white/10 focus:ring-[#ff4e00]"
                    placeholder="https://example.com/photo.jpg"
                  />
                </div>
                <DialogFooter className="pt-4">
                  <Button 
                    type="submit" 
                    disabled={loading}
                    className="w-full bg-[#ff4e00] hover:bg-[#ff4e00]/90 text-white font-bold h-12 rounded-xl"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : 'Save Changes'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-bold">{user.displayName}</h2>
          <p className="text-gray-500 text-sm">{user.email}</p>
        </div>
        <Button 
          onClick={() => setIsEditing(true)}
          variant="outline" 
          className="rounded-full border-white/10 bg-white/5 hover:bg-white/10 h-8 text-xs"
        >
          Edit Profile
        </Button>
      </div>

      <div className="px-6 grid grid-cols-3 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col items-center p-3 bg-[#141414] rounded-2xl border border-white/5">
            <span className="text-xl font-bold text-white">{stat.value}</span>
            <span className="text-[10px] text-gray-500 uppercase font-semibold tracking-wider">{stat.label}</span>
          </div>
        ))}
      </div>

      <div className="px-6 space-y-6">
        {/* Language Switcher */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-widest text-gray-500">{t('language')}</h3>
          <div className="flex gap-2">
            {[
              { code: 'en', label: 'English' },
              { code: 'kk', label: 'Қазақ' },
              { code: 'ru', label: 'Русский' }
            ].map((lang) => (
              <button
                key={lang.code}
                onClick={() => i18n.changeLanguage(lang.code)}
                className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all border ${
                  i18n.language === lang.code 
                    ? 'bg-[#ff4e00] border-[#ff4e00] text-white shadow-lg shadow-[#ff4e00]/20' 
                    : 'bg-[#141414] border-white/5 text-gray-400 hover:border-white/10'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Actions / Developer Tools */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-widest text-gray-500">{t('quick_actions')}</h3>
          <Button 
            onClick={handleSeedData}
            disabled={seeding}
            variant="outline"
            className="w-full h-14 rounded-2xl border-[#ff4e00]/20 bg-[#ff4e00]/5 hover:bg-[#ff4e00]/10 text-[#ff4e00] flex items-center justify-center gap-3 font-bold border-dashed"
          >
            {seeding ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <Sparkles size={20} />
            )}
            {t('add_sample')}
          </Button>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-widest text-gray-500">{t('my_listings')}</h3>
          {loadingProducts ? (
            <div className="grid grid-cols-2 gap-4">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="aspect-square w-full rounded-2xl bg-[#141414]" />
                  <Skeleton className="h-4 w-3/4 bg-[#141414]" />
                  <Skeleton className="h-4 w-1/2 bg-[#141414]" />
                </div>
              ))}
            </div>
          ) : userProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-4">
              {userProducts.map((product) => (
                <div key={product.id} className="bg-[#141414] rounded-2xl border border-white/5 overflow-hidden">
                  <div className="aspect-square bg-[#1a1a1a]">
                    {product.images?.[0] && (
                      <img src={product.images[0]} alt={product.title} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="p-2">
                    <div className="text-xs font-bold truncate">{product.title}</div>
                    <div className="text-[#ff4e00] font-bold text-sm">{product.price.toLocaleString()} {t('currency_symbol')}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center bg-[#141414] rounded-2xl border border-dashed border-white/10">
              <p className="text-gray-500 text-xs">{t('no_listings_yet', "You haven't listed anything yet.")}</p>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Button 
            onClick={handleLogout}
            variant="ghost" 
            className="w-full h-14 text-red-500 hover:text-red-400 hover:bg-red-500/10 rounded-2xl flex items-center justify-center gap-2 font-bold"
          >
            <LogOut size={20} />
            {t('logout')}
          </Button>
        </div>
      </div>
    </div>
  );
}
