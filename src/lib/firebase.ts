import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  MenuHighlightRecord,
  ReviewRecord,
  SharedPhotoRecord,
} from '../types/gastronomy';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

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
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

const VALID_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned && VALID_ID_PATTERN.test(cleaned) ? cleaned : 'unknown_id';
}

function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return sanitizeId(`${prefix}_${Date.now()}_${rand}`);
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (typeof val === 'number') return val;
  return Date.now();
}

export function subscribePublicReviews(
  onData: (reviews: ReviewRecord[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = 'reviews';
  const q = query(
    collection(db, path),
    where('visibility', '==', 'public'),
    orderBy('createdAt', 'desc'),
    limit(60),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ReviewRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          placeId: String(data.placeId ?? ''),
          restaurantName: String(data.restaurantName ?? ''),
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? '美食旅人'),
          authorPhotoUrl: String(data.authorPhotoUrl ?? ''),
          rating: Number(data.rating ?? 5),
          recommendedDish: String(data.recommendedDish ?? ''),
          comment: String(data.comment ?? ''),
          visitPeriod: String(data.visitPeriod ?? ''),
          visibility: 'public',
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createReview(input: {
  placeId: string;
  restaurantName: string;
  rating: number;
  recommendedDish: string;
  comment: string;
  visitPeriod: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('請先登入 Google 帳號才能發表評分與評論。');

  const reviewId = generateDocId('rev');
  const path = `reviews/${reviewId}`;
  const clampedRating = Math.min(5, Math.max(1, Math.round(input.rating)));

  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      placeId: sanitizeId(input.placeId),
      restaurantName: input.restaurantName.trim().slice(0, 140) || '韓國餐廳',
      authorId: sanitizeId(user.uid),
      authorName: (user.displayName || '韓國美食愛好者').trim().slice(0, 80),
      authorPhotoUrl: (user.photoURL || '').slice(0, 500),
      rating: clampedRating,
      recommendedDish: input.recommendedDish.trim().slice(0, 100),
      comment: input.comment.trim().slice(0, 1200),
      visitPeriod: input.visitPeriod.trim().slice(0, 40) || '近期造訪',
      visibility: 'public',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateReview(
  reviewId: string,
  input: {
    rating: number;
    recommendedDish: string;
    comment: string;
    visitPeriod: string;
  },
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('請先登入 Google 帳號。');

  const path = `reviews/${reviewId}`;
  const clampedRating = Math.min(5, Math.max(1, Math.round(input.rating)));
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      rating: clampedRating,
      recommendedDish: input.recommendedDish.trim().slice(0, 100),
      comment: input.comment.trim().slice(0, 1200),
      visitPeriod: input.visitPeriod.trim().slice(0, 40) || '近期造訪',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReview(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeSharedPhotos(
  onData: (photos: SharedPhotoRecord[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = 'shared_photos';
  const q = query(
    collection(db, path),
    where('visibility', '==', 'public'),
    orderBy('createdAt', 'desc'),
    limit(48),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: SharedPhotoRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          placeId: String(data.placeId ?? ''),
          restaurantName: String(data.restaurantName ?? ''),
          dishName: String(data.dishName ?? ''),
          caption: String(data.caption ?? ''),
          photoUrl: String(data.photoUrl ?? ''),
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? '旅人攝影'),
          likesCount: Number(data.likesCount ?? 0),
          visibility: 'public',
          createdAtMs: toMillis(data.createdAt),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createSharedPhoto(input: {
  placeId: string;
  restaurantName: string;
  dishName: string;
  caption: string;
  photoUrl: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('請先登入 Google 帳號才能分享美食照片。');

  const photoId = generateDocId('photo');
  const path = `shared_photos/${photoId}`;
  try {
    await setDoc(doc(db, 'shared_photos', photoId), {
      placeId: sanitizeId(input.placeId),
      restaurantName: input.restaurantName.trim().slice(0, 140) || '韓國餐廳',
      dishName: input.dishName.trim().slice(0, 100),
      caption: input.caption.trim().slice(0, 400),
      photoUrl: input.photoUrl.trim().slice(0, 180000),
      authorId: sanitizeId(user.uid),
      authorName: (user.displayName || '韓國旅人').trim().slice(0, 80),
      likesCount: 0,
      visibility: 'public',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSharedPhoto(photoId: string): Promise<void> {
  const path = `shared_photos/${photoId}`;
  try {
    await deleteDoc(doc(db, 'shared_photos', photoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function checkUserLikedPhoto(photoId: string): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  const uid = sanitizeId(user.uid);
  const path = `shared_photos/${photoId}/likes/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'shared_photos', photoId, 'likes', uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function togglePhotoLike(photoId: string): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) throw new Error('請先登入 Google 帳號才能按讚照片。');
  const uid = sanitizeId(user.uid);
  const likeRef = doc(db, 'shared_photos', photoId, 'likes', uid);
  const photoRef = doc(db, 'shared_photos', photoId);

  try {
    const existingLike = await getDoc(likeRef);
    const batch = writeBatch(db);
    if (existingLike.exists()) {
      batch.delete(likeRef);
      batch.update(photoRef, { likesCount: increment(-1) });
      await batch.commit();
      return false;
    } else {
      batch.set(likeRef, {
        userId: uid,
        createdAt: serverTimestamp(),
      });
      batch.update(photoRef, { likesCount: increment(1) });
      await batch.commit();
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shared_photos/${photoId}`);
  }
}

export function subscribeMenuHighlights(
  onData: (items: MenuHighlightRecord[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = 'menu_highlights';
  const q = query(
    collection(db, path),
    where('visibility', '==', 'public'),
    orderBy('createdAt', 'desc'),
    limit(60),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: MenuHighlightRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        const spice = data.spiceLevel;
        const validSpice =
          spice === '不辣' || spice === '微辣' || spice === '中辣' || spice === '大辣'
            ? spice
            : '不辣';
        return {
          id: d.id,
          placeId: String(data.placeId ?? ''),
          restaurantName: String(data.restaurantName ?? ''),
          dishName: String(data.dishName ?? ''),
          koreanName: String(data.koreanName ?? ''),
          priceKrw: String(data.priceKrw ?? ''),
          description: String(data.description ?? ''),
          spiceLevel: validSpice,
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? '旅人推薦'),
          visibility: 'public',
          createdAtMs: toMillis(data.createdAt),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createMenuHighlight(input: {
  placeId: string;
  restaurantName: string;
  dishName: string;
  koreanName: string;
  priceKrw: string;
  description: string;
  spiceLevel: '不辣' | '微辣' | '中辣' | '大辣';
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('請先登入 Google 帳號才能新增特色菜色推薦。');

  const itemId = generateDocId('menu');
  const path = `menu_highlights/${itemId}`;
  try {
    await setDoc(doc(db, 'menu_highlights', itemId), {
      placeId: sanitizeId(input.placeId),
      restaurantName: input.restaurantName.trim().slice(0, 140) || '韓國餐廳',
      dishName: input.dishName.trim().slice(0, 100),
      koreanName: input.koreanName.trim().slice(0, 100),
      priceKrw: input.priceKrw.trim().slice(0, 40),
      description: input.description.trim().slice(0, 400),
      spiceLevel: input.spiceLevel,
      authorId: sanitizeId(user.uid),
      authorName: (user.displayName || '韓國美食旅人').trim().slice(0, 80),
      visibility: 'public',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMenuHighlight(itemId: string): Promise<void> {
  const path = `menu_highlights/${itemId}`;
  try {
    await deleteDoc(doc(db, 'menu_highlights', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadUserFavoriteIds(uid: string): Promise<string[]> {
  const cleanUid = sanitizeId(uid);
  const path = `users/${cleanUid}`;
  try {
    const snap = await getDoc(doc(db, 'users', cleanUid));
    if (!snap.exists()) return [];
    const data = snap.data();
    return Array.isArray(data.favoritePlaceIds)
      ? data.favoritePlaceIds.filter((x): x is string => typeof x === 'string')
      : [];
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserFavoriteIds(
  user: User,
  favoritePlaceIds: string[],
): Promise<void> {
  const cleanUid = sanitizeId(user.uid);
  const path = `users/${cleanUid}`;
  const bounded = Array.from(new Set(favoritePlaceIds.map(sanitizeId))).slice(0, 50);

  try {
    const ref = doc(db, 'users', cleanUid);
    const snap = await getDoc(ref);
    const payload = {
      uid: cleanUid,
      displayName: (user.displayName || '美食旅人').trim().slice(0, 80),
      favoritePlaceIds: bounded,
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(ref, {
        displayName: payload.displayName,
        favoritePlaceIds: payload.favoritePlaceIds,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Compresses a user-selected image file to a crisp JPEG data URL under 160KB
 * so it stays well within Firestore document and schema limits.
 */
export async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('無法讀取圖片檔案'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('圖片格式不支援'));
      img.onload = () => {
        const maxDim = 760;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('瀏覽器不支援圖片壓縮'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.78;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 160000 && quality > 0.3) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > 175000) {
          reject(new Error('壓縮後圖片仍過大，請選擇解析度較低或改用圖片網址'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
