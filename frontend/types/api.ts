export type Role = "CUSTOMER" | "RESTAURANT" | "RIDER" | "ADMIN";

export type ApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
  meta?: { page: number; limit: number; total: number; totalPages: number };
};

export type ApiError = {
  success: false;
  message: string;
  statusCode: number;
  errors?: { field?: string; message: string }[];
};

export type User = {
  _id?: string;
  id?: string;
  fullName: string;
  email: string;
  phone: string;
  role: Role;
  isActive: boolean;
  isVerified: boolean;
  profileImage: string | null;
  createdAt?: string;
};

export type AuthPayload = {
  user: User;
  accessToken: string;
};

export type Restaurant = {
  _id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string;
  logo: string | null;
  coverImage: string | null;
  cuisineTypes: string[];
  address: string;
  phone: string;
  openingHours: { day: string; open: string; close: string; isClosed: boolean }[];
  averageRating: number;
  totalReviews: number;
  minimumOrderAmount: number;
  estimatedPreparationTime: number;
  deliveryAvailability: boolean;
  isOpen: boolean;
  isTemporarilyPaused: boolean;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  commissionPercentage?: number;
};

export type Category = {
  _id: string;
  restaurantId: string;
  name: string;
  description?: string;
  image?: string | null;
  displayOrder?: number;
  isActive: boolean;
};

export type MenuItem = {
  _id: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  image: string | null;
  isAvailable: boolean;
  preparationTime: number;
  isFeatured: boolean;
};

export type Address = {
  _id: string;
  customerId: string;
  label?: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  area: string;
  city?: string;
  deliveryInstructions?: string;
  isDefault?: boolean;
};

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "READY_FOR_PICKUP"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"
  | "REJECTED";

export type Order = {
  _id: string;
  orderNumber: string;
  customerId: string | User;
  restaurantId: string | Restaurant;
  riderId?: string | User | null;
  items: {
    menuItemId: string;
    name: string;
    price: number;
    quantity: number;
    image: string | null;
    lineTotal: number;
  }[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: "COD";
  paymentStatus: string;
  orderStatus: OrderStatus;
  deliveryAddressSnapshot: Address;
  restaurantSnapshot: { name: string; phone: string; address: string; slug: string };
  customerNotes?: string;
  rejectionReason?: string;
  cancellationReason?: string;
  estimatedDeliveryTime?: string | null;
  couponCode?: string | null;
  platformCommission?: number;
  restaurantEarnings?: number;
  riderEarning?: number;
  events?: {
    _id: string;
    previousStatus: string;
    newStatus: string;
    actorRole: string;
    note?: string;
    createdAt: string;
  }[];
  createdAt: string;
};

export type PublicSettings = {
  platformName: string;
  deliveryFee: number;
  minimumOrderAmount: number;
  freeDeliveryThreshold: number;
  supportPhone: string;
  supportEmail: string;
  maintenanceMode: boolean;
};

export type NotificationItem = {
  _id: string;
  title: string;
  message: string;
  type: string;
  relatedOrderId?: string | null;
  isRead: boolean;
  createdAt: string;
};

export type ChatMessage = {
  _id: string;
  orderId: string;
  senderId: string;
  senderRole: Role;
  senderName: string;
  body: string;
  createdAt: string;
};

export type Review = {
  _id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  customerId?: { fullName?: string };
};

export type RiderProfile = {
  _id: string;
  userId: User | string;
  phone: string;
  vehicleType?: string;
  vehicleNumber?: string;
  isAvailable: boolean;
  isActive: boolean;
  totalDeliveries: number;
  totalEarnings: number;
};

export type Coupon = {
  _id: string;
  code: string;
  discountType: "PERCENTAGE" | "FLAT";
  discountValue: number;
  minimumOrderAmount?: number;
  maximumDiscount?: number;
  usageLimit?: number;
  usageCount?: number;
  startDate: string;
  expiryDate: string;
  isActive: boolean;
};

export type DeliveryZone = {
  _id: string;
  name: string;
  city?: string;
  areas?: string[];
  deliveryFee: number;
  isActive: boolean;
};
