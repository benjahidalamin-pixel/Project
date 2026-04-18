export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  location: string;
  createdAt: any; // Firestore Timestamp
  images: string[];
  sellerId: string;
  sellerName: string;
  favoritesCount: number;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  createdAt: any;
}

export interface Chat {
  id: string;
  participants: string[];
  productId: string;
  productTitle: string;
  lastMessage: string;
  updatedAt: any;
  otherParticipantName?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  listingsCount: number;
  purchasesCount: number;
  favoritesCount: number;
}
