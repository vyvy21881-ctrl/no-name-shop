import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  REGEX_ID,
  REGEX_ORDER_ID,
  type Order,
  type OrderLineItem,
  type OrderProof,
  type OrderStatus,
  type OrderTracking,
  type PaymentMethod,
  type Product,
  type StoreSettings,
} from '../types/shop';
import {
  buildItemSummary,
  DEFAULT_STORE_SETTINGS,
  generateOrderId,
  roundMoney,
  STARTER_PRODUCTS,
} from './catalog';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export async function checkIsAdminUser(uid: string | undefined, email: string | null | undefined, emailVerified: boolean | undefined): Promise<boolean> {
  if (!uid) return false;
  if (emailVerified === true && email === ADMIN_EMAIL) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Product);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  const path = 'storeSettings/shop';
  try {
    const snap = await getDoc(doc(db, 'storeSettings', 'shop'));
    if (!snap.exists()) {
      return DEFAULT_STORE_SETTINGS;
    }
    return { ...DEFAULT_STORE_SETTINGS, ...(snap.data() as Partial<StoreSettings>) };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

export async function saveStoreSettings(settings: Omit<StoreSettings, 'updatedAt'>): Promise<void> {
  const path = 'storeSettings/shop';
  try {
    const ref = doc(db, 'storeSettings', 'shop');
    const existing = await getDoc(ref);
    const payload: Record<string, unknown> = {
      shopName: settings.shopName.trim().slice(0, 60),
      shopKhmerName: (settings.shopKhmerName ?? '').trim().slice(0, 80),
      abaAccountName: settings.abaAccountName.trim().slice(0, 80),
      abaAccountNumber: settings.abaAccountNumber.trim().slice(0, 40),
      telegramHandle: settings.telegramHandle.trim().slice(0, 60),
      phone: (settings.phone ?? '').trim().slice(0, 40),
      deliveryFee: Math.max(0, Math.min(100, roundMoney(Number(settings.deliveryFee) || 0))),
      freeDeliveryThreshold: Math.max(0, Math.min(5000, roundMoney(Number(settings.freeDeliveryThreshold) || 0))),
      announcement: (settings.announcement ?? '').trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveProduct(
  product: Omit<Product, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const cleanId = product.id.trim();
  if (!REGEX_ID.test(cleanId)) {
    throw new Error('Product ID can only contain letters, numbers, dashes, and underscores.');
  }
  const path = `products/${cleanId}`;
  try {
    const ref = doc(db, 'products', cleanId);
    const cleanColors = product.colors.map((c) => c.trim()).filter(Boolean).slice(0, 8);
    const cleanSizes = product.sizes.map((s) => s.trim()).filter(Boolean).slice(0, 8);
    const baseData: Record<string, unknown> = {
      name: product.name.trim().slice(0, 80),
      khmerName: (product.khmerName ?? '').trim().slice(0, 100),
      category: product.category,
      price: Math.max(0.5, Math.min(5000, roundMoney(Number(product.price) || 1))),
      description: product.description.trim().slice(0, 600),
      imageUrl: product.imageUrl.trim().slice(0, 400),
      colors: cleanColors.length > 0 ? cleanColors : ['Washed Black'],
      sizes: cleanSizes.length > 0 ? cleanSizes : ['One Size'],
      tag: (product.tag ?? '').trim().slice(0, 32),
      inStock: Boolean(product.inStock),
      featured: Boolean(product.featured),
      sortOrder: Math.max(0, Math.min(9999, Math.round(Number(product.sortOrder) || 10))),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(ref, {
        ...baseData,
        id: cleanId,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, baseData);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface CreateOrderInput {
  customerName: string;
  contact: string;
  address: string;
  notes?: string;
  paymentMethod: PaymentMethod;
  paymentRef?: string;
  slip?: {
    fileName: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    dataUrl: string;
  } | null;
  subtotal: number;
  deliveryFee: number;
  total: number;
  items: OrderLineItem[];
}

export async function createOrderAtomic(input: CreateOrderInput): Promise<OrderTracking> {
  const orderId = generateOrderId();
  const path = `orders/${orderId}`;
  try {
    const cleanItems = input.items.slice(0, 15).map((item) => {
      const entry: OrderLineItem = {
        productId: item.productId.slice(0, 64),
        name: item.name.slice(0, 80),
        price: roundMoney(item.price),
        color: item.color.slice(0, 40),
        size: item.size.slice(0, 40),
        quantity: Math.max(1, Math.min(50, Math.round(item.quantity))),
      };
      if (item.customNote && item.customNote.trim()) {
        entry.customNote = item.customNote.trim().slice(0, 120);
      }
      return entry;
    });

    const itemCount = cleanItems.reduce((sum, item) => sum + item.quantity, 0);
    const itemSummary = buildItemSummary(cleanItems);
    const subtotal = roundMoney(input.subtotal);
    const deliveryFee = roundMoney(input.deliveryFee);
    const total = roundMoney(subtotal + deliveryFee);
    const hasPaymentSlip = Boolean(input.slip && input.paymentMethod === 'ABA_KHQR');
    const statusNote =
      input.paymentMethod === 'COD'
        ? 'Order received — pay cash on delivery.'
        : hasPaymentSlip
          ? 'Order received — verifying payment slip.'
          : 'Order received — awaiting payment confirmation.';

    const orderData: Record<string, unknown> = {
      orderId,
      customerName: input.customerName.trim().slice(0, 80),
      contact: input.contact.trim().slice(0, 80),
      address: input.address.trim().slice(0, 280),
      paymentMethod: input.paymentMethod,
      hasPaymentSlip,
      status: 'Pending',
      statusNote,
      subtotal,
      deliveryFee,
      total,
      itemCount,
      itemSummary,
      items: cleanItems,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (input.notes && input.notes.trim()) {
      orderData.notes = input.notes.trim().slice(0, 280);
    }
    if (input.paymentRef && input.paymentRef.trim()) {
      orderData.paymentRef = input.paymentRef.trim().slice(0, 64);
    }
    if (hasPaymentSlip && input.slip) {
      orderData.paymentSlipName = input.slip.fileName.trim().slice(0, 120) || 'payment-slip.jpg';
    }

    const trackingData: Record<string, unknown> = {
      orderId,
      status: 'Pending',
      statusNote,
      paymentMethod: input.paymentMethod,
      hasPaymentSlip,
      itemCount,
      itemSummary,
      total,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), orderData);
    batch.set(doc(db, 'orderTracking', orderId), trackingData);

    if (hasPaymentSlip && input.slip) {
      batch.set(doc(db, 'orders', orderId, 'proof', 'slip'), {
        orderId,
        fileName: input.slip.fileName.trim().slice(0, 120) || 'payment-slip.jpg',
        mimeType: input.slip.mimeType,
        dataUrl: input.slip.dataUrl,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();

    return {
      orderId,
      status: 'Pending',
      statusNote,
      paymentMethod: input.paymentMethod,
      hasPaymentSlip,
      itemCount,
      itemSummary,
      total,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchOrderTracking(rawOrderId: string): Promise<OrderTracking | null> {
  const cleanId = rawOrderId.trim().toUpperCase();
  if (!REGEX_ORDER_ID.test(cleanId)) {
    throw new Error('Please enter a valid Order ID format (for example, ORD-1001).');
  }
  const path = `orderTracking/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'orderTracking', cleanId));
    if (!snap.exists()) return null;
    return snap.data() as OrderTracking;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAdminOrders(): Promise<Order[]> {
  if (!auth.currentUser) return [];
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOrderProof(orderId: string): Promise<OrderProof | null> {
  const path = `orders/${orderId}/proof/slip`;
  try {
    const snap = await getDoc(doc(db, 'orders', orderId, 'proof', 'slip'));
    if (!snap.exists()) return null;
    return snap.data() as OrderProof;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateOrderStatusAtomic(
  orderId: string,
  status: OrderStatus,
  statusNote: string,
  paymentRef?: string,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    const cleanNote = statusNote.trim().slice(0, 160);
    const orderUpdate: Record<string, unknown> = {
      status,
      statusNote: cleanNote,
      updatedAt: serverTimestamp(),
    };
    if (paymentRef !== undefined) {
      orderUpdate.paymentRef = paymentRef.trim().slice(0, 64);
    }

    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', orderId), orderUpdate);
    batch.update(doc(db, 'orderTracking', orderId), {
      status,
      statusNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderAtomic(orderId: string, hasPaymentSlip: boolean): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'orders', orderId));
    batch.delete(doc(db, 'orderTracking', orderId));
    if (hasPaymentSlip) {
      batch.delete(doc(db, 'orders', orderId, 'proof', 'slip'));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterStore(): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);

    for (const product of STARTER_PRODUCTS) {
      const ref = doc(db, 'products', product.id);
      batch.set(ref, {
        ...product,
        khmerName: product.khmerName ?? '',
        tag: product.tag ?? '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'storeSettings', 'shop'), {
      ...DEFAULT_STORE_SETTINGS,
      updatedAt: serverTimestamp(),
    });

    const sampleOrders: { order: Record<string, unknown>; tracking: Record<string, unknown> }[] = [
      {
        order: {
          orderId: 'ORD-1001',
          customerName: 'Dara Sok',
          contact: '@darasok_pp',
          address: "Road 21, Commune Svay Rolum, Sa'ang, Kandal",
          notes: 'Please stitch initials "DR" on the front pocket.',
          paymentMethod: 'ABA_KHQR',
          paymentRef: 'ABA-88412',
          hasPaymentSlip: false,
          status: 'Packed',
          statusNote: 'Custom stitch finished & packed in studio bag.',
          subtotal: 38,
          deliveryFee: 2,
          total: 40,
          itemCount: 1,
          itemSummary: 'Archive Washed Backpack ×1',
          items: [
            {
              productId: 'archive-canvas-pack',
              name: 'Archive Washed Backpack',
              price: 38,
              color: 'Washed Black',
              size: '22L Standard',
              quantity: 1,
              customNote: 'Stitch: DR',
            },
          ],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        tracking: {
          orderId: 'ORD-1001',
          status: 'Packed',
          statusNote: 'Custom stitch finished & packed in studio bag.',
          paymentMethod: 'ABA_KHQR',
          hasPaymentSlip: false,
          itemCount: 1,
          itemSummary: 'Archive Washed Backpack ×1',
          total: 40,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      },
      {
        order: {
          orderId: 'ORD-1002',
          customerName: 'Sreyna Chan',
          contact: '096 551 204',
          address: "National Road 21, Prek Koy, Sa'ang, Kandal",
          paymentMethod: 'COD',
          hasPaymentSlip: false,
          status: 'Shipped',
          statusNote: 'Out with local rider — ETA today.',
          subtotal: 48,
          deliveryFee: 0,
          total: 48,
          itemCount: 2,
          itemSummary: 'Distressed Zip Hoodie ×1, Chrome Star Boxy Tee ×1',
          items: [
            {
              productId: 'static-grunge-zip-hoodie',
              name: 'Distressed Zip Hoodie',
              price: 32,
              color: 'Washed Charcoal',
              size: 'L',
              quantity: 1,
            },
            {
              productId: 'chrome-star-boxy-tee',
              name: 'Chrome Star Boxy Tee',
              price: 16,
              color: 'Faded Black',
              size: 'M',
              quantity: 1,
            },
          ],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        tracking: {
          orderId: 'ORD-1002',
          status: 'Shipped',
          statusNote: 'Out with local rider — ETA today.',
          paymentMethod: 'COD',
          hasPaymentSlip: false,
          itemCount: 2,
          itemSummary: 'Distressed Zip Hoodie ×1, Chrome Star Boxy Tee ×1',
          total: 48,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      },
    ];

    for (const s of sampleOrders) {
      const id = String(s.order.orderId);
      const existingTrack = await getDoc(doc(db, 'orderTracking', id));
      if (!existingTrack.exists()) {
        batch.set(doc(db, 'orders', id), s.order);
        batch.set(doc(db, 'orderTracking', id), s.tracking);
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
