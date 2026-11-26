import { pgTable, serial, text, integer, numeric, boolean, timestamp, jsonb, bigint } from 'drizzle-orm/pg-core';

// Users table (Firebase Auth linkage)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  role: text('role').default('customer'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Categories table
export const categories = pgTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  nameEn: text('name_en'),
  order: integer('order').default(0),
  scheduleEnabled: boolean('schedule_enabled').default(false),
  scheduleStartTime: text('schedule_start_time'),
  scheduleEndTime: text('schedule_end_time'),
  scheduleAction: text('schedule_action').default('hide_outside'),
});

// Menu items table
export const menuItems = pgTable('menu_items', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  nameEn: text('name_en'),
  price: numeric('price').notNull(),
  categoryId: text('category_id').notNull(),
  description: text('description'),
  descriptionEn: text('description_en'),
  image: text('image'),
  available: boolean('available').default(true),
  calories: integer('calories'),
});

// Tables table
export const tables = pgTable('tables', {
  id: serial('id').primaryKey(),
  tableNumber: integer('table_number').notNull().unique(),
  capacity: integer('capacity').default(4),
  location: text('location').default('main_hall'),
  status: text('status').default('available'), // 'available', 'busy', 'bill_requested'
  activeSessionDeviceId: text('active_session_device_id'),
  activeSessionCustomerName: text('active_session_customer_name'),
  currentOrderId: text('current_order_id'),
  seatedAt: text('seated_at'),
  firstOrderAt: text('first_order_at'),
  lastActiveHeartbeat: bigint('last_active_heartbeat', { mode: 'number' }),
  billRequested: boolean('bill_requested').default(false),
  billRequestedAt: text('bill_requested_at'),
  tableDelivered: boolean('table_delivered').default(false),
});

// Orders table
export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  tableNumber: integer('table_number').notNull(),
  items: jsonb('items').notNull(),
  notes: text('notes'),
  paymentMethod: text('payment_method').default('cash'),
  customerName: text('customer_name'),
  customerPhone: text('customer_phone'),
  deviceId: text('device_id'),
  couponCode: text('coupon_code'),
  discountAmount: numeric('discount_amount').default('0'),
  total: numeric('total').notNull(),
  status: text('status').default('pending'), // 'pending', 'preparing', 'ready', 'delivered', 'completed', 'cancelled'
  createdAt: timestamp('created_at').defaultNow(),
  timestamp: bigint('timestamp', { mode: 'number' }),
  deliveredAt: timestamp('delivered_at'),
  billRequested: boolean('bill_requested').default(false),
  billRequestedAt: timestamp('bill_requested_at'),
});

// Bill requests table
export const billRequests = pgTable('bill_requests', {
  id: text('id').primaryKey(),
  tableNumber: integer('table_number').notNull(),
  deviceId: text('device_id'),
  customerName: text('customer_name'),
  customerPhone: text('customer_phone'),
  totalAmount: numeric('total_amount').default('0'),
  status: text('status').default('pending'), // 'pending', 'settled'
  requestedAt: timestamp('requested_at').defaultNow(),
  settledAt: timestamp('settled_at'),
});

// System settings table
export const systemSettings = pgTable('system_settings', {
  id: text('id').primaryKey().default('global'),
  settings: jsonb('settings').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Promotional banners table
export const banners = pgTable('banners', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  subtitle: text('subtitle'),
  image: text('image'),
  active: boolean('active').default(true),
  badgeText: text('badge_text'),
  mealTime: text('meal_time').default('all'),
  targetCategoryId: text('target_category_id'),
  targetCouponCode: text('target_coupon_code'),
  targetDiscountPercent: integer('target_discount_percent'),
  linkType: text('link_type'),
  scheduleEnabled: boolean('schedule_enabled').default(false),
  scheduleStartTime: text('schedule_start_time'),
  scheduleEndTime: text('schedule_end_time'),
  autoHideOutsideSchedule: boolean('auto_hide_outside_schedule').default(false),
});

// Coupons table
export const coupons = pgTable('coupons', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  discountType: text('discount_type').default('percentage'),
  discountValue: numeric('discount_value').notNull(),
  active: boolean('active').default(true),
  usageCount: integer('usage_count').default(0),
});

// Customers directory table
export const customers = pgTable('customers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone'),
  totalOrders: integer('total_orders').default(0),
  totalSpent: numeric('total_spent').default('0'),
  lastVisit: timestamp('last_visit'),
  createdAt: timestamp('created_at').defaultNow(),
});
