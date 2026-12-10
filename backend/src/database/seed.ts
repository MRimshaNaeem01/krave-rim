import 'dotenv/config';
import mongoose from 'mongoose';
import * as argon2 from 'argon2';
import { UserSchema } from '../users/schemas/user.schema';
import { RestaurantSchema, ApprovalStatus } from '../restaurants/schemas/restaurant.schema';
import { CategorySchema } from '../categories/schemas/category.schema';
import { MenuItemSchema } from '../menu/schemas/menu-item.schema';
import { AddressSchema } from '../addresses/schemas/address.schema';
import { FavoriteSchema } from '../favorites/schemas/favorite.schema';
import { OrderSchema, OrderStatus, PaymentMethod, PaymentStatus } from '../orders/schemas/order.schema';
import { OrderEventSchema } from '../orders/schemas/order-event.schema';
import { RiderProfileSchema } from '../riders/schemas/rider-profile.schema';
import { DeliverySchema, DeliveryStatus } from '../deliveries/schemas/delivery.schema';
import { ReviewSchema } from '../reviews/schemas/review.schema';
import { CouponSchema, DiscountType } from '../coupons/schemas/coupon.schema';
import { NotificationSchema } from '../notifications/schemas/notification.schema';
import { DeliveryZoneSchema } from '../settings/schemas/delivery-zone.schema';
import { SettingSchema } from '../settings/schemas/setting.schema';
import { CounterSchema } from '../common/schemas/counter.schema';

async function run() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/kraverim';
  const reset = process.argv.includes('--reset');
  await mongoose.connect(uri);
  const db = mongoose.connection;
  console.log('Connected to MongoDB');

  const User = db.model('User', UserSchema);
  const Restaurant = db.model('Restaurant', RestaurantSchema);
  const Category = db.model('Category', CategorySchema);
  const MenuItem = db.model('MenuItem', MenuItemSchema);
  const Address = db.model('Address', AddressSchema);
  const Favorite = db.model('Favorite', FavoriteSchema);
  const Order = db.model('Order', OrderSchema);
  const OrderEvent = db.model('OrderEvent', OrderEventSchema);
  const RiderProfile = db.model('RiderProfile', RiderProfileSchema);
  const Delivery = db.model('Delivery', DeliverySchema);
  const Review = db.model('Review', ReviewSchema);
  const Coupon = db.model('Coupon', CouponSchema);
  const Notification = db.model('Notification', NotificationSchema);
  const DeliveryZone = db.model('DeliveryZone', DeliveryZoneSchema);
  const Setting = db.model('Setting', SettingSchema);
  const Counter = db.model('Counter', CounterSchema);

  if (reset) {
    console.log('Resetting collections...');
    await User.deleteMany({});
    await Restaurant.deleteMany({});
    await Category.deleteMany({});
    await MenuItem.deleteMany({});
    await Address.deleteMany({});
    await Favorite.deleteMany({});
    await Order.deleteMany({});
    await OrderEvent.deleteMany({});
    await RiderProfile.deleteMany({});
    await Delivery.deleteMany({});
    await Review.deleteMany({});
    await Coupon.deleteMany({});
    await Notification.deleteMany({});
    await DeliveryZone.deleteMany({});
    await Setting.deleteMany({});
    await Counter.deleteMany({});
  }

  const existingAdmin = await User.findOne({ email: 'admin@kraverim.local' });
  if (existingAdmin && !reset) {
    console.log('Seed appears to already exist. Use --reset to reseed.');
    await mongoose.disconnect();
    return;
  }

  const hash = (p: string) => argon2.hash(p);
  const admin = await User.create({ fullName: 'KraveRim Admin', email: 'admin@kraverim.local', phone: '+923000000001', passwordHash: await hash('Admin@123'), role: 'ADMIN', isActive: true, isVerified: true });

  const customerData = [
    ['Ayesha Malik','customer@kraverim.local','+923001111001'],
    ['Bilal Ahmed','bilal@kraverim.local','+923001111002'],
    ['Sana Raza','sana@kraverim.local','+923001111003'],
    ['Usman Tariq','usman@kraverim.local','+923001111004'],
    ['Hira Noor','hira@kraverim.local','+923001111005'],
  ];
  const customers = [] as any[];
  for (const [fullName,email,phone] of customerData) {
    customers.push(await User.create({ fullName, email, phone, passwordHash: await hash('Customer@123'), role: 'CUSTOMER', isActive: true, isVerified: true }));
  }

  const ownerData = [
    ['Restaurant Owner Demo','restaurant@kraverim.local','+923002222001'],
    ['Nadia Foods','owner2@kraverim.local','+923002222002'],
    ['Hassan Grill','owner3@kraverim.local','+923002222003'],
    ['Maria Bakes','owner4@kraverim.local','+923002222004'],
    ['Zain Burgers','owner5@kraverim.local','+923002222005'],
  ];
  const owners = [] as any[];
  for (const [fullName,email,phone] of ownerData) {
    owners.push(await User.create({ fullName, email, phone, passwordHash: await hash('Restaurant@123'), role: 'RESTAURANT', isActive: true, isVerified: true }));
  }

  const riderData = [
    ['Rider Demo','rider@kraverim.local','+923003333001','Bike','BWN-101'],
    ['Imran Rider','rider2@kraverim.local','+923003333002','Bike','BWN-102'],
    ['Kashif Rider','rider3@kraverim.local','+923003333003','Bike','BWN-103'],
    ['Salman Rider','rider4@kraverim.local','+923003333004','Bike','BWN-104'],
    ['Faisal Rider','rider5@kraverim.local','+923003333005','Bike','BWN-105'],
  ];
  const riders = [] as any[];
  for (const [fullName,email,phone,vehicleType,vehicleNumber] of riderData) {
    const u = await User.create({ fullName, email, phone, passwordHash: await hash('Rider@123'), role: 'RIDER', isActive: true, isVerified: true });
    const p = await RiderProfile.create({ userId: u._id, phone, vehicleType, vehicleNumber, isAvailable: true, isActive: true, totalDeliveries: 0, totalEarnings: 0 });
    riders.push({ user: u, profile: p });
  }

  await Setting.create({ key: 'default', platformName: 'KraveRim', deliveryFee: 100, defaultCommissionPercentage: 10, minimumOrderAmount: 300, freeDeliveryThreshold: 2000, supportPhone: '+92-300-0000000', supportEmail: 'support@kraverim.local', maintenanceMode: false, riderEarningPerDelivery: 80 });

  const zones = [
    { name: 'City Center', city: 'Bahawalnagar', areas: ['Model Town', 'Main Bazaar', 'Ghalla Mandi'], deliveryFee: 80, isActive: true },
    { name: 'Canal Road Area', city: 'Bahawalnagar', areas: ['Canal Colony', 'Satellite Town'], deliveryFee: 100, isActive: true },
    { name: 'Outer Area', city: 'Bahawalnagar', areas: ['Minchinabad Road', 'Fort Abbas Road'], deliveryFee: 150, isActive: true },
  ];
  await DeliveryZone.insertMany(zones);

  const restDefs = [
    { owner: owners[0], name: 'Spice Garden (Demo)', slug: 'spice-garden-demo', cuisineTypes: ['Pakistani','BBQ'], address: 'Model Town, Bahawalnagar', phone: '+923111111001', min: 300, prep: 25, commission: 10, desc: 'Flavorful Pakistani classics and BBQ. Demo restaurant for KraveRim development.', cover: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=1200&q=80' },
    { owner: owners[1], name: 'Biryani House (Demo)', slug: 'biryani-house-demo', cuisineTypes: ['Biryani','Pakistani'], address: 'Main Bazaar, Bahawalnagar', phone: '+923111111002', min: 250, prep: 20, commission: 12, desc: 'Aromatic biryani and rice dishes. Demo restaurant.', cover: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=1200&q=80' },
    { owner: owners[2], name: 'Grill & Chill (Demo)', slug: 'grill-and-chill-demo', cuisineTypes: ['BBQ','Fast Food'], address: 'Canal Colony, Bahawalnagar', phone: '+923111111003', min: 400, prep: 30, commission: 10, desc: 'Grilled favorites and quick bites. Demo restaurant.', cover: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200&q=80' },
    { owner: owners[3], name: 'Sweet Cravings (Demo)', slug: 'sweet-cravings-demo', cuisineTypes: ['Desserts','Bakery'], address: 'Satellite Town, Bahawalnagar', phone: '+923111111004', min: 200, prep: 15, commission: 8, desc: 'Desserts and bakery treats. Demo restaurant.', cover: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=1200&q=80' },
    { owner: owners[4], name: 'Burger Barn (Demo)', slug: 'burger-barn-demo', cuisineTypes: ['Burgers','Fast Food'], address: 'Ghalla Mandi, Bahawalnagar', phone: '+923111111005', min: 350, prep: 20, commission: 10, desc: 'Juicy burgers and fries. Demo restaurant.', cover: 'https://images.unsplash.com/photo-1568901345627-9de830628fc4?w=1200&q=80' },
  ];
  const restaurants = [] as any[];
  for (const r of restDefs) {
    restaurants.push(await Restaurant.create({
      ownerId: r.owner._id, name: r.name, slug: r.slug, description: r.desc,
      logo: r.cover, coverImage: r.cover, cuisineTypes: r.cuisineTypes, address: r.address, phone: r.phone,
      openingHours: [ { day: 'Mon-Sun', open: '11:00', close: '23:00', isClosed: false } ],
      averageRating: 4.5, totalReviews: 0, minimumOrderAmount: r.min, estimatedPreparationTime: r.prep,
      deliveryAvailability: true, isOpen: true, isTemporarilyPaused: false, approvalStatus: ApprovalStatus.APPROVED, commissionPercentage: r.commission,
    }));
  }

  // categories and items
  const foodImg = {
    karahi: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=800&q=80',
    tikka: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=800&q=80',
    naan: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&q=80',
    biryani: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=800&q=80',
    rice: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=800&q=80',
    grill: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80',
    wrap: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=800&q=80',
    cake: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&q=80',
    dessert: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=800&q=80',
    drink: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=800&q=80',
    burger: 'https://images.unsplash.com/photo-1568901345627-9de830628fc4?w=800&q=80',
    fries: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=800&q=80',
  };
  const menuDefs: Record<string, {cats: {name: string, items: [string, number, string, string][]}[]}> = {
    'spice-garden-demo': { cats: [
      { name: 'Karahi', items: [['Chicken Karahi (Half)', 850, 'Rich tomato-based karahi', foodImg.karahi], ['Chicken Karahi (Full)', 1600, 'Full portion for sharing', foodImg.karahi]] },
      { name: 'BBQ', items: [['Chicken Tikka', 450, 'Smoky grilled tikka', foodImg.tikka], ['Seekh Kabab', 500, 'Juicy seekh kababs', foodImg.grill]] },
      { name: 'Breads', items: [['Naan', 40, 'Fresh tandoor naan', foodImg.naan], ['Roti', 25, 'Whole wheat roti', foodImg.naan]] },
    ]},
    'biryani-house-demo': { cats: [
      { name: 'Biryani', items: [['Chicken Biryani', 350, 'Classic chicken biryani', foodImg.biryani], ['Beef Biryani', 450, 'Spicy beef biryani', foodImg.biryani]] },
      { name: 'Rice', items: [['Chicken Pulao', 320, 'Mild pulao', foodImg.rice], ['Plain Rice', 180, 'Steamed rice', foodImg.rice]] },
      { name: 'Sides', items: [['Raita', 60, 'Yogurt raita', foodImg.rice], ['Salad', 50, 'Fresh salad', foodImg.rice]] },
    ]},
    'grill-and-chill-demo': { cats: [
      { name: 'Grill', items: [['Malai Boti', 650, 'Creamy malai boti', foodImg.grill], ['Beef Boti', 700, 'Tender beef boti', foodImg.tikka]] },
      { name: 'Fast Food', items: [['Chicken Wrap', 380, 'Grilled chicken wrap', foodImg.wrap], ['Loaded Fries', 350, 'Fries with toppings', foodImg.fries]] },
    ]},
    'sweet-cravings-demo': { cats: [
      { name: 'Cakes', items: [['Chocolate Slice', 280, 'Rich chocolate cake', foodImg.cake], ['Red Velvet Slice', 320, 'Red velvet cake', foodImg.cake]] },
      { name: 'Desserts', items: [['Kheer Cup', 180, 'Traditional kheer', foodImg.dessert], ['Brownie', 250, 'Fudgy brownie', foodImg.dessert]] },
      { name: 'Drinks', items: [['Cold Coffee', 300, 'Iced coffee', foodImg.drink], ['Lemonade', 180, 'Fresh lemonade', foodImg.drink]] },
    ]},
    'burger-barn-demo': { cats: [
      { name: 'Burgers', items: [['Classic Beef Burger', 450, 'Juicy beef patty', foodImg.burger], ['Chicken Burger', 400, 'Crispy chicken burger', foodImg.burger], ['Zinger Burger', 480, 'Spicy zinger', foodImg.burger]] },
      { name: 'Fries & Sides', items: [['Regular Fries', 180, 'Crispy fries', foodImg.fries], ['Cheese Fries', 280, 'Fries with cheese', foodImg.fries]] },
      { name: 'Drinks', items: [['Soft Drink', 100, 'Chilled drink', foodImg.drink]] },
    ]},
  };

  const allMenuItems: any[] = [];
  for (const rest of restaurants) {
    const def = menuDefs[rest.slug];
    let order = 0;
    for (const catDef of def.cats) {
      const cat = await Category.create({ restaurantId: rest._id, name: catDef.name, description: '', displayOrder: order++, isActive: true });
      for (const [name, price, description, image] of catDef.items) {
        const item = await MenuItem.create({ restaurantId: rest._id, categoryId: cat._id, name, description, price, image, isAvailable: true, preparationTime: 15, isFeatured: Math.random() > 0.7 });
        allMenuItems.push(item);
      }
    }
  }

  // addresses for customers
  const addresses: any[] = [];
  for (const c of customers) {
    addresses.push(await Address.create({ customerId: c._id, label: 'Home', recipientName: c.fullName, phone: c.phone, addressLine: 'House 12, Street 3', area: 'Model Town', city: 'Bahawalnagar', deliveryInstructions: 'Call on arrival', isDefault: true }));
  }

  // coupons
  await Coupon.create({ code: 'WELCOME100', discountType: DiscountType.FIXED, discountValue: 100, minimumOrderAmount: 500, maximumDiscount: 100, usageLimit: 500, usageCount: 0, startDate: new Date('2026-01-01'), expiryDate: new Date('2027-12-31'), isActive: true });
  await Coupon.create({ code: 'KRAVE10', discountType: DiscountType.PERCENT, discountValue: 10, minimumOrderAmount: 800, maximumDiscount: 200, usageLimit: 1000, usageCount: 0, startDate: new Date('2026-01-01'), expiryDate: new Date('2027-12-31'), isActive: true });

  // sample orders across statuses
  const statuses = [OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.PREPARING, OrderStatus.READY_FOR_PICKUP, OrderStatus.OUT_FOR_DELIVERY, OrderStatus.DELIVERED, OrderStatus.DELIVERED, OrderStatus.DELIVERED, OrderStatus.CANCELLED, OrderStatus.REJECTED, OrderStatus.PENDING, OrderStatus.DELIVERED, OrderStatus.OUT_FOR_DELIVERY, OrderStatus.PREPARING, OrderStatus.CONFIRMED];
  let seq = 0;
  for (let i = 0; i < statuses.length; i++) {
    const status = statuses[i];
    const customer = customers[i % customers.length];
    const rest = restaurants[i % restaurants.length];
    const restItems = allMenuItems.filter(m => m.restaurantId.toString() === rest._id.toString()).slice(0, 2);
    const items = restItems.map(m => ({ menuItemId: m._id, name: m.name, price: m.price, quantity: 1, image: m.image, lineTotal: m.price }));
    const subtotal = items.reduce((s, it) => s + it.lineTotal, 0);
    const deliveryFee = 100;
    const totalAmount = subtotal + deliveryFee;
    seq++;
    const orderNumber = `KR-2026-${String(seq).padStart(4,'0')}`;
    const order = await Order.create({
      orderNumber, customerId: customer._id, restaurantId: rest._id, riderId: ['OUT_FOR_DELIVERY','DELIVERED'].includes(status) ? riders[i % riders.length].user._id : null,
      items, subtotal, discount: 0, deliveryFee, totalAmount, paymentMethod: PaymentMethod.COD, paymentStatus: status === 'DELIVERED' ? PaymentStatus.PAID : PaymentStatus.PENDING,
      orderStatus: status,
      deliveryAddressSnapshot: { label: 'Home', recipientName: customer.fullName, phone: customer.phone, addressLine: 'House 12, Street 3', area: 'Model Town', city: 'Bahawalnagar', deliveryInstructions: 'Call on arrival' },
      restaurantSnapshot: { name: rest.name, phone: rest.phone, address: rest.address, slug: rest.slug },
      customerNotes: '', rejectionReason: status === 'REJECTED' ? 'Item unavailable (demo)' : '', cancellationReason: status === 'CANCELLED' ? 'Customer changed mind (demo)' : '',
      estimatedDeliveryTime: new Date(Date.now() + 45*60000),
      commissionPercentage: 10, platformCommission: Math.round(subtotal*0.1), restaurantEarnings: subtotal - Math.round(subtotal*0.1), riderEarning: 80,
      couponCode: null,
    });
    await OrderEvent.create({ orderId: order._id, previousStatus: 'PENDING', newStatus: status, changedBy: admin._id, actorRole: 'ADMIN', note: 'Seeded sample order' });
    if (['OUT_FOR_DELIVERY','DELIVERED'].includes(status)) {
      await Delivery.create({ orderId: order._id, riderId: riders[i % riders.length].user._id, assignedBy: admin._id, assignedAt: new Date(), pickedUpAt: new Date(), deliveredAt: status === 'DELIVERED' ? new Date() : null, deliveryStatus: status === 'DELIVERED' ? DeliveryStatus.DELIVERED : DeliveryStatus.OUT_FOR_DELIVERY, deliveryNotes: 'Seeded delivery' });
    }
  }
  await Counter.create({ key: 'order-2026', seq });

  // reviews for delivered orders
  const delivered = await Order.find({ orderStatus: OrderStatus.DELIVERED }).limit(10);
  for (const o of delivered) {
    try {
      await Review.create({ customerId: o.customerId, restaurantId: o.restaurantId, orderId: o._id, rating: 5 - (Math.floor(Math.random()*2)), comment: 'Great food and timely delivery. (Demo review)', isVisible: true });
    } catch {}
  }
  // recalc ratings
  for (const r of restaurants) {
    const agg = await Review.aggregate([{ $match: { restaurantId: r._id, isVisible: true } }, { $group: { _id: '$restaurantId', avg: { $avg: '$rating' }, count: { $sum: 1 } } }]);
    const a = agg[0]; if (a) await Restaurant.findByIdAndUpdate(r._id, { averageRating: Math.round(a.avg*10)/10, totalReviews: a.count });
  }

  const favCustomer = customers[0];
  if (favCustomer && restaurants.length) {
    await Favorite.insertMany(
      restaurants.slice(0, 3).map((r) => ({ customerId: favCustomer._id, restaurantId: r._id })),
    );
  }

  // notifications
  for (const c of customers.slice(0,3)) {
    await Notification.create({ recipientId: c._id, title: 'Welcome to KraveRim', message: 'Discover local restaurants and order your favorites in Bahawalnagar.', type: 'WELCOME', relatedOrderId: null, isRead: false });
  }

  console.log('Seed complete.');
  console.log('Demo accounts:');
  console.log(' Admin: admin@kraverim.local / Admin@123');
  console.log(' Customer: customer@kraverim.local / Customer@123');
  console.log(' Restaurant: restaurant@kraverim.local / Restaurant@123');
  console.log(' Rider: rider@kraverim.local / Rider@123');
  await mongoose.disconnect();
}

run().catch((e) => { console.error(e); process.exit(1); });
