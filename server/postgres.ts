import { db } from '../src/db/index.ts';
import {
  categories,
  menuItems,
  tables,
  orders,
  billRequests,
  systemSettings,
  banners,
  coupons,
  customers
} from '../src/db/schema.ts';
import { eq, desc } from 'drizzle-orm';
import {
  initialCategories,
  initialMenuItems,
  initialTables,
  initialSettings,
  initialBanners,
  initialCoupons,
  initialCustomers
} from '../src/lib/storeConstants.ts';

let isCloudSqlInitialized = false;

export async function initCloudSql(syncStore: Record<string, any>) {
  if (!process.env.SQL_HOST || !process.env.SQL_DB_NAME) {
    console.log('[Cloud SQL] SQL_HOST not set, skipping Cloud SQL initialization');
    return false;
  }

  try {
    console.log('[Cloud SQL] Connecting to PostgreSQL instance...');

    // 1. Categories
    const existingCats = await db.select().from(categories);
    if (existingCats.length === 0) {
      console.log('[Cloud SQL] Seeding initial categories...');
      for (const cat of initialCategories) {
        await db.insert(categories).values({
          id: cat.id,
          name: cat.name,
          nameEn: cat.nameEn || '',
          order: cat.order || 0,
          scheduleEnabled: cat.scheduleEnabled || false,
          scheduleStartTime: cat.scheduleStartTime || '',
          scheduleEndTime: cat.scheduleEndTime || '',
          scheduleAction: cat.scheduleAction || 'hide_outside'
        }).onConflictDoNothing();
      }
      syncStore['categories'] = initialCategories;
    } else {
      syncStore['categories'] = existingCats.map(c => ({
        ...c,
        nameEn: c.nameEn || undefined,
        order: c.order ?? 0,
        scheduleEnabled: c.scheduleEnabled ?? false,
        scheduleStartTime: c.scheduleStartTime || undefined,
        scheduleEndTime: c.scheduleEndTime || undefined,
        scheduleAction: (c.scheduleAction as any) || 'hide_outside'
      }));
    }

    // 2. Menu Items
    const existingItems = await db.select().from(menuItems);
    if (existingItems.length === 0) {
      console.log('[Cloud SQL] Seeding initial menu items...');
      for (const item of initialMenuItems) {
        await db.insert(menuItems).values({
          id: item.id,
          name: item.name,
          nameEn: item.nameEn || '',
          price: String(item.price),
          categoryId: item.categoryId,
          description: item.description || '',
          descriptionEn: item.descriptionEn || '',
          image: item.image || '',
          available: item.available !== false,
          calories: item.calories || null
        }).onConflictDoNothing();
      }
      syncStore['menu_items'] = initialMenuItems;
    } else {
      syncStore['menu_items'] = existingItems.map(m => ({
        id: m.id,
        name: m.name,
        nameEn: m.nameEn || undefined,
        price: Number(m.price) || 0,
        categoryId: m.categoryId,
        description: m.description || '',
        descriptionEn: m.descriptionEn || undefined,
        image: m.image || '',
        available: m.available !== false,
        calories: m.calories || undefined
      }));
    }

    // 3. Tables
    const existingTables = await db.select().from(tables);
    if (existingTables.length === 0) {
      console.log('[Cloud SQL] Seeding initial tables...');
      for (const t of initialTables) {
        if (Number(t.tableNumber) <= 0) continue;
        await db.insert(tables).values({
          tableNumber: t.tableNumber,
          capacity: t.capacity || 4,
          location: t.location || 'main_hall',
          status: 'available',
          billRequested: false
        }).onConflictDoNothing();
      }
      syncStore['tables'] = initialTables.filter(t => Number(t.tableNumber) > 0).map(t => ({ ...t, status: 'available' }));
    } else {
      syncStore['tables'] = existingTables.filter(t => Number(t.tableNumber) > 0).map(t => ({
        id: `tbl-${t.tableNumber}`,
        tableNumber: t.tableNumber,
        capacity: t.capacity ?? 4,
        location: t.location || 'main_hall',
        status: (t.status as any) || 'available',
        activeSessionDeviceId: t.activeSessionDeviceId || undefined,
        activeSessionCustomerName: t.activeSessionCustomerName || undefined,
        currentOrderId: t.currentOrderId || undefined,
        seatedAt: t.seatedAt || undefined,
        firstOrderAt: t.firstOrderAt || undefined,
        lastActiveHeartbeat: t.lastActiveHeartbeat || undefined,
        billRequested: t.billRequested ?? false,
        billRequestedAt: t.billRequestedAt || undefined,
        tableDelivered: t.tableDelivered ?? false
      }));
    }

    // 4. System Settings
    const existingSettings = await db.select().from(systemSettings).where(eq(systemSettings.id, 'global'));
    if (existingSettings.length === 0 || !existingSettings[0].settings) {
      console.log('[Cloud SQL] Seeding system settings...');
      await db.insert(systemSettings).values({
        id: 'global',
        settings: initialSettings
      }).onConflictDoUpdate({
        target: systemSettings.id,
        set: { settings: initialSettings, updatedAt: new Date() }
      });
      syncStore['settings'] = initialSettings;
    } else {
      syncStore['settings'] = existingSettings[0].settings;
    }

    // 5. Orders
    const existingOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
    syncStore['orders'] = existingOrders.map(o => ({
      id: o.id,
      tableNumber: o.tableNumber,
      items: o.items,
      notes: o.notes || undefined,
      paymentMethod: (o.paymentMethod as any) || 'cash',
      customerName: o.customerName || undefined,
      customerPhone: o.customerPhone || undefined,
      deviceId: o.deviceId || undefined,
      couponCode: o.couponCode || undefined,
      discountAmount: Number(o.discountAmount) || 0,
      total: Number(o.total) || 0,
      status: (o.status as any) || 'pending',
      createdAt: o.createdAt ? o.createdAt.toISOString() : new Date().toISOString(),
      timestamp: o.timestamp || Date.now(),
      deliveredAt: o.deliveredAt ? o.deliveredAt.toISOString() : undefined,
      billRequested: o.billRequested ?? false
    }));

    // 6. Bill Requests
    const existingBills = await db.select().from(billRequests);
    syncStore['bill_requests'] = existingBills.map(b => ({
      id: b.id,
      tableNumber: b.tableNumber,
      deviceId: b.deviceId || undefined,
      customerName: b.customerName || undefined,
      customerPhone: b.customerPhone || undefined,
      totalAmount: Number(b.totalAmount) || 0,
      status: (b.status as any) || 'pending',
      requestedAt: b.requestedAt ? b.requestedAt.toISOString() : new Date().toISOString(),
      settledAt: b.settledAt ? b.settledAt.toISOString() : undefined
    }));

    // 7. Banners
    const existingBanners = await db.select().from(banners);
    if (existingBanners.length === 0) {
      for (const b of initialBanners) {
        await db.insert(banners).values({
          id: b.id,
          title: b.title,
          subtitle: b.subtitle || '',
          image: b.image || '',
          active: b.active !== false,
          badgeText: b.badgeText || '',
          mealTime: b.mealTime || 'all',
          scheduleEnabled: b.scheduleEnabled || false,
          scheduleStartTime: b.scheduleStartTime || '',
          scheduleEndTime: b.scheduleEndTime || '',
          autoHideOutsideSchedule: b.autoHideOutsideSchedule || false
        }).onConflictDoNothing();
      }
      syncStore['banners'] = initialBanners;
    } else {
      syncStore['banners'] = existingBanners;
    }

    // 8. Coupons
    const existingCoupons = await db.select().from(coupons);
    if (existingCoupons.length === 0) {
      for (const c of initialCoupons) {
        await db.insert(coupons).values({
          id: c.id,
          code: c.code,
          discountType: c.discountType || 'percentage',
          discountValue: String(c.discountValue || 10),
          active: c.active !== false,
          usageCount: c.usageCount || 0
        }).onConflictDoNothing();
      }
      syncStore['coupons'] = initialCoupons;
    } else {
      syncStore['coupons'] = existingCoupons.map(c => ({
        ...c,
        discountType: (c.discountType as any) || 'percentage',
        discountValue: Number(c.discountValue) || 10
      }));
    }

    // 9. Customers
    const existingCustomers = await db.select().from(customers);
    syncStore['customers'] = existingCustomers.map(c => ({
      ...c,
      phone: c.phone || '',
      totalOrders: c.totalOrders || 0,
      totalSpent: Number(c.totalSpent) || 0,
      lastVisit: c.lastVisit ? c.lastVisit.toISOString() : new Date().toISOString(),
      createdAt: c.createdAt ? c.createdAt.toISOString() : new Date().toISOString()
    }));

    isCloudSqlInitialized = true;
    console.log('[Cloud SQL] Database loaded and synced with Cloud SQL PostgreSQL successfully!');
    return true;
  } catch (error) {
    console.error('[Cloud SQL] Initialization error:', error);
    return false;
  }
}

export async function saveOrderToCloudSql(order: any) {
  if (!isCloudSqlInitialized || !order || !order.id) return;
  try {
    await db.insert(orders).values({
      id: String(order.id),
      tableNumber: Number(order.tableNumber) || 1,
      items: order.items || [],
      notes: order.notes || null,
      paymentMethod: order.paymentMethod || 'cash',
      customerName: order.customerName || null,
      customerPhone: order.customerPhone || null,
      deviceId: order.deviceId || null,
      couponCode: order.couponCode || null,
      discountAmount: String(order.discountAmount || 0),
      total: String(order.total || 0),
      status: order.status || 'pending',
      createdAt: order.createdAt ? new Date(order.createdAt) : new Date(),
      timestamp: typeof order.timestamp === 'number' ? order.timestamp : Date.now(),
      deliveredAt: order.deliveredAt ? new Date(order.deliveredAt) : null,
      billRequested: Boolean(order.billRequested),
      billRequestedAt: order.billRequestedAt ? new Date(order.billRequestedAt) : null
    }).onConflictDoUpdate({
      target: orders.id,
      set: {
        status: order.status || 'pending',
        total: String(order.total || 0),
        items: order.items || [],
        notes: order.notes || null,
        deliveredAt: order.deliveredAt ? new Date(order.deliveredAt) : null,
        billRequested: Boolean(order.billRequested),
        billRequestedAt: order.billRequestedAt ? new Date(order.billRequestedAt) : null
      }
    });
  } catch (error) {
    console.error(`[Cloud SQL] Error saving order ${order.id}:`, error);
  }
}

export async function saveTableToCloudSql(table: any) {
  if (!isCloudSqlInitialized || !table || Number(table.tableNumber) <= 0) return;
  try {
    await db.insert(tables).values({
      tableNumber: Number(table.tableNumber),
      capacity: Number(table.capacity) || 4,
      location: table.location || 'main_hall',
      status: table.status || 'available',
      activeSessionDeviceId: table.activeSessionDeviceId || null,
      activeSessionCustomerName: table.activeSessionCustomerName || null,
      currentOrderId: table.currentOrderId || null,
      seatedAt: table.seatedAt || null,
      firstOrderAt: table.firstOrderAt || null,
      lastActiveHeartbeat: typeof table.lastActiveHeartbeat === 'number' ? table.lastActiveHeartbeat : null,
      billRequested: Boolean(table.billRequested),
      billRequestedAt: table.billRequestedAt || null,
      tableDelivered: Boolean(table.tableDelivered)
    }).onConflictDoUpdate({
      target: tables.tableNumber,
      set: {
        capacity: Number(table.capacity) || 4,
        location: table.location || 'main_hall',
        status: table.status || 'available',
        activeSessionDeviceId: table.activeSessionDeviceId || null,
        activeSessionCustomerName: table.activeSessionCustomerName || null,
        currentOrderId: table.currentOrderId || null,
        seatedAt: table.seatedAt || null,
        firstOrderAt: table.firstOrderAt || null,
        lastActiveHeartbeat: typeof table.lastActiveHeartbeat === 'number' ? table.lastActiveHeartbeat : null,
        billRequested: Boolean(table.billRequested),
        billRequestedAt: table.billRequestedAt || null,
        tableDelivered: Boolean(table.tableDelivered)
      }
    });
  } catch (error) {
    console.error(`[Cloud SQL] Error saving table ${table.tableNumber}:`, error);
  }
}

export async function saveBillToCloudSql(bill: any) {
  if (!isCloudSqlInitialized || !bill || !bill.id) return;
  try {
    await db.insert(billRequests).values({
      id: String(bill.id),
      tableNumber: Number(bill.tableNumber) || 1,
      deviceId: bill.deviceId || null,
      customerName: bill.customerName || null,
      customerPhone: bill.customerPhone || null,
      totalAmount: String(bill.totalAmount || 0),
      status: bill.status || 'pending',
      requestedAt: bill.requestedAt ? new Date(bill.requestedAt) : new Date(),
      settledAt: bill.settledAt ? new Date(bill.settledAt) : null
    }).onConflictDoUpdate({
      target: billRequests.id,
      set: {
        status: bill.status || 'pending',
        totalAmount: String(bill.totalAmount || 0),
        settledAt: bill.settledAt ? new Date(bill.settledAt) : null
      }
    });
  } catch (error) {
    console.error(`[Cloud SQL] Error saving bill ${bill.id}:`, error);
  }
}

export async function saveKeyToCloudSql(key: string, data: any) {
  if (!isCloudSqlInitialized) return;
  try {
    if (key === 'settings') {
      await db.insert(systemSettings).values({
        id: 'global',
        settings: data
      }).onConflictDoUpdate({
        target: systemSettings.id,
        set: { settings: data, updatedAt: new Date() }
      });
    } else if (key === 'orders' && Array.isArray(data)) {
      for (const o of data) {
        await saveOrderToCloudSql(o);
      }
    } else if (key === 'tables' && Array.isArray(data)) {
      for (const t of data) {
        await saveTableToCloudSql(t);
      }
    } else if (key === 'bill_requests' && Array.isArray(data)) {
      for (const b of data) {
        await saveBillToCloudSql(b);
      }
    }
  } catch (error) {
    console.error(`[Cloud SQL] Error saving key ${key}:`, error);
  }
}
