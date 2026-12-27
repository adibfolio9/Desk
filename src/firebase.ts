import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

// Blueprint volumetric constraints (kept synchronized with firebase-blueprint.json & firestore.rules)
export const LIMITS = {
  displayNameMax: 100,
  emailMax: 254,
  photoUrlMax: 512,
  recipientNameMax: 100,
  noteMax: 300,
  itemIdMax: 100,
  itemNameMax: 120,
  itemVariantMax: 200,
  itemsMax: 20,
  itemQtyMax: 20,
  totalQtyMax: 400,
} as const;

export interface OrderLineItem {
  id: string;
  name: string;
  variant: string;
  qty: number;
}

export interface SaveOrderInput {
  recipientName: string;
  note: string;
  items: OrderLineItem[];
}

export interface SavedOrderRecord {
  orderId: string;
  recipientName: string;
  userEmail: string;
  totalQty: number;
  status: 'requested';
}

function clampStr(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function generateOrderId(): string {
  const year = new Date().getFullYear();
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase().replace(/[^A-Z0-9]/g, 'X');
  const num = String(Math.floor(1000 + Math.random() * 9000));
  return `GS-${year}-${suffix}-${num}`;
}

export async function syncUserProfile(user: User): Promise<void> {
  if (!user.email) return;
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = clampStr(user.displayName || user.email.split('@')[0] || 'Customer', LIMITS.displayNameMax);
  const photoURL = user.photoURL && user.photoURL.length <= LIMITS.photoUrlMax ? user.photoURL : undefined;

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!existingSnap.exists()) {
    const payload: Record<string, unknown> = {
      uid: user.uid,
      displayName,
      email: clampStr(user.email, LIMITS.emailMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (photoURL) payload.photoURL = photoURL;

    try {
      await setDoc(ref, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return;
  }

  const current = existingSnap.data();
  const nextPhoto = photoURL ?? current.photoURL;
  const nameChanged = current.displayName !== displayName;
  const photoChanged = Boolean(photoURL && current.photoURL !== photoURL);
  if (!nameChanged && !photoChanged) {
    return;
  }

  const updatePayload: Record<string, unknown> = {
    displayName,
    updatedAt: serverTimestamp(),
  };
  if (typeof nextPhoto === 'string' && nextPhoto.length <= LIMITS.photoUrlMax) {
    updatePayload.photoURL = nextPhoto;
  }

  try {
    await updateDoc(ref, updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  await syncUserProfile(credential.user);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function saveOrderToFirestore(input: SaveOrderInput): Promise<SavedOrderRecord> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.email) {
    throw new Error('Please sign in with Google to place your order.');
  }

  const sanitizedItems: OrderLineItem[] = input.items.slice(0, LIMITS.itemsMax).map((item) => ({
    id: clampStr(item.id, LIMITS.itemIdMax) || 'desk-item',
    name: clampStr(item.name, LIMITS.itemNameMax) || 'Green Soul Desk',
    variant: clampStr(item.variant, LIMITS.itemVariantMax) || 'Standard finish',
    qty: Math.max(1, Math.min(LIMITS.itemQtyMax, Math.round(item.qty))),
  }));

  if (sanitizedItems.length === 0) {
    throw new Error('Your cart is empty.');
  }

  const totalQty = Math.min(
    LIMITS.totalQtyMax,
    sanitizedItems.reduce((sum, item) => sum + item.qty, 0),
  );
  const recipientName = clampStr(input.recipientName, LIMITS.recipientNameMax);
  const note = clampStr(input.note, LIMITS.noteMax);
  const orderId = generateOrderId();
  const orderPath = `orders/${orderId}`;

  const payload = {
    orderId,
    userId: currentUser.uid,
    userEmail: clampStr(currentUser.email, LIMITS.emailMax),
    recipientName,
    note,
    items: sanitizedItems,
    totalQty,
    status: 'requested' as const,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, orderPath);
  }

  return {
    orderId,
    recipientName,
    userEmail: payload.userEmail,
    totalQty,
    status: 'requested',
  };
}

export async function loadUserOrders(uid: string): Promise<SavedOrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        orderId: String(data.orderId ?? d.id),
        recipientName: String(data.recipientName ?? ''),
        userEmail: String(data.userEmail ?? ''),
        totalQty: Number(data.totalQty ?? 0),
        status: 'requested' as const,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
