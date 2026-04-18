import { db, collection, addDoc, serverTimestamp } from './firebase';

const SAMPLE_PRODUCTS = [
  {
    title: 'iPhone 15 Pro - 256GB',
    description: 'Brand new iPhone 15 Pro in Titanium. Never opened, comes with full warranty. Features the A17 Pro chip and advanced camera system.',
    price: 450000,
    category: 'electronics',
    location: 'Almaty',
    images: [
      'https://picsum.photos/seed/iphone15/800/800',
      'https://picsum.photos/seed/iphone15-2/800/800'
    ],
    sellerName: 'Apple Store Official',
    favoritesCount: 12
  },
  {
    title: 'MacBook Pro 14" M3 Chip',
    description: 'Powerful MacBook Pro with M3 chip, 16GB RAM, and 512GB SSD. Perfect for developers and creative professionals. Space Gray color.',
    price: 720000,
    category: 'electronics',
    location: 'Astana',
    images: [
      'https://picsum.photos/seed/macbook/800/800',
      'https://picsum.photos/seed/macbook-2/800/800'
    ],
    sellerName: 'Tech Hub',
    favoritesCount: 8
  },
  {
    title: 'Samsung Front Load Washing Machine',
    description: 'High-efficiency front load washer with Steam Sanitize+. 4.5 cu. ft. capacity. Energy Star certified and very quiet operation.',
    price: 337000,
    category: 'home',
    location: 'Shymkent',
    images: [
      'https://picsum.photos/seed/washer/800/800',
      'https://picsum.photos/seed/washer-2/800/800'
    ],
    sellerName: 'Home Depot Outlet',
    favoritesCount: 5
  },
  {
    title: 'Sony WH-1000XM5 Headphones',
    description: 'Industry-leading noise canceling wireless headphones. 30-hour battery life and crystal clear hands-free calling. Silver color.',
    price: 157000,
    category: 'electronics',
    location: 'Karaganda',
    images: [
      'https://picsum.photos/seed/headphones/800/800',
      'https://picsum.photos/seed/headphones-2/800/800'
    ],
    sellerName: 'Audio Pro',
    favoritesCount: 24
  },
  {
    title: 'iPad Air (5th Gen) - Blue',
    description: 'iPad Air with M1 chip, 10.9-inch Liquid Retina display, and 64GB storage. Supports Apple Pencil (2nd Gen) and Magic Keyboard.',
    price: 247000,
    category: 'electronics',
    location: 'Aktobe',
    images: [
      'https://picsum.photos/seed/ipad/800/800'
    ],
    sellerName: 'Digital Nomad',
    favoritesCount: 15
  }
];

export const seedSampleElectronics = async (userId: string) => {
  try {
    const productsRef = collection(db, 'products');
    for (const product of SAMPLE_PRODUCTS) {
      await addDoc(productsRef, {
        ...product,
        sellerId: userId,
        createdAt: serverTimestamp()
      });
    }
    console.log('Sample electronics seeded successfully!');
  } catch (error) {
    console.error('Error seeding sample electronics:', error);
    throw error;
  }
};
