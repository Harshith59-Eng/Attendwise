import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase.js';
import { clampTarget } from '../utils/attendance.js';

function assertDb() {
  if (!db) {
    throw new Error('Cloud Firestore is not initialized.');
  }
}

function userDocRef(uid) {
  return doc(db, 'users', uid);
}

function subjectsCollectionRef(uid) {
  return collection(db, 'users', uid, 'subjects');
}

function subjectDocRef(uid, subjectId) {
  return doc(db, 'users', uid, 'subjects', subjectId);
}

function normalizeSubjectForCloud(subject) {
  const conducted = Math.max(0, Math.min(10000, Math.floor(Number(subject.conducted) || 0)));
  const attended = Math.max(0, Math.min(conducted, Math.floor(Number(subject.attended) || 0)));
  const rawName = String(subject.name ?? '').trim().slice(0, 60);
  const code = String(subject.code ?? '').trim().toUpperCase().slice(0, 16);
  const color =
    typeof subject.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(subject.color)
      ? subject.color
      : '#6366f1';

  return {
    name: rawName,
    code,
    conducted,
    attended,
    color,
  };
}

function normalizeSubjectFromCloud(docSnap) {
  const data = docSnap.data() || {};
  const conducted = Math.max(0, Math.floor(Number(data.conducted) || 0));
  const attended = Math.max(0, Math.min(conducted, Math.floor(Number(data.attended) || 0)));
  const updatedAt =
    data.updatedAt && typeof data.updatedAt.toDate === 'function'
      ? data.updatedAt.toDate().toISOString()
      : new Date().toISOString();

  return {
    id: docSnap.id,
    name: typeof data.name === 'string' ? data.name : 'Untitled Subject',
    code: typeof data.code === 'string' ? data.code : '',
    conducted,
    attended,
    color: typeof data.color === 'string' ? data.color : '#6366f1',
    updatedAt,
  };
}

function buildUserProfilePayload(user, target, includeCreatedAt = false) {
  const payload = {
    target: clampTarget(target),
    schemaVersion: 1,
    updatedAt: serverTimestamp(),
  };

  if (user?.email) {
    payload.email = String(user.email).slice(0, 254);
  }
  if (user?.displayName) {
    payload.displayName = String(user.displayName).slice(0, 120);
  }
  if (includeCreatedAt) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

/**
 * Ensure users/{uid} exists without overwriting an existing user's saved target.
 * Returns { exists, data }.
 */
export async function ensureUserDoc(user, fallbackTarget = 75) {
  assertDb();
  const ref = userDocRef(user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return { exists: true, data: snap.data() };
  }
  await setDoc(ref, buildUserProfilePayload(user, fallbackTarget, true));
  return { exists: false, data: { target: clampTarget(fallbackTarget), schemaVersion: 1 } };
}

/**
 * Fetch current subjects once (used to decide whether to show the local-data migration prompt).
 */
export async function fetchSubjectsOnce(uid) {
  assertDb();
  const snap = await getDocs(subjectsCollectionRef(uid));
  return snap.docs.map(normalizeSubjectFromCloud);
}

/**
 * Subscribe to real-time updates for users/{uid} settings (target %).
 */
export function subscribeUserSettings(uid, onData, onError) {
  assertDb();
  return onSnapshot(
    userDocRef(uid),
    (snap) => {
      if (!snap.exists()) {
        onData({ exists: false, target: 75 });
        return;
      }
      const data = snap.data() || {};
      const target = clampTarget(data.target ?? 75);
      onData({ exists: true, target, data });
    },
    (error) => {
      onError?.(error);
    }
  );
}

/**
 * Subscribe to real-time updates for users/{uid}/subjects.
 */
export function subscribeSubjects(uid, onData, onError) {
  assertDb();
  return onSnapshot(
    subjectsCollectionRef(uid),
    (snap) => {
      const subjects = snap.docs
        .map(normalizeSubjectFromCloud)
        .sort((a, b) => a.name.localeCompare(b.name));
      onData(subjects);
    },
    (error) => {
      onError?.(error);
    }
  );
}

/**
 * Persist updated target percentage for the signed-in user.
 */
export async function saveUserTarget(uid, target, user = null) {
  assertDb();
  const ref = userDocRef(uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    await updateDoc(ref, {
      target: clampTarget(target),
      updatedAt: serverTimestamp(),
    });
  } else {
    await setDoc(ref, buildUserProfilePayload(user, target, true));
  }
}

/**
 * Create a new subject doc or restore a deleted subject with its previous ID.
 */
export async function createOrRestoreSubject(uid, subject) {
  assertDb();
  const ref = subjectDocRef(uid, subject.id);
  const payload = {
    ...normalizeSubjectForCloud(subject),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(ref, payload);
}

/**
 * Update an existing subject document in place.
 */
export async function updateSubjectDoc(uid, subjectId, fields) {
  assertDb();
  const ref = subjectDocRef(uid, subjectId);
  await updateDoc(ref, {
    ...normalizeSubjectForCloud(fields),
    updatedAt: serverTimestamp(),
  });
}

/**
 * Delete a single subject document.
 */
export async function deleteSubjectDoc(uid, subjectId) {
  assertDb();
  await deleteDoc(subjectDocRef(uid, subjectId));
}

/**
 * Atomically replace all subjects for a user (used for Import Local Data, Load Sample, and Reset).
 */
export async function batchReplaceSubjects(uid, subjects, target = 75, user = null) {
  assertDb();
  const existingSnap = await getDocs(subjectsCollectionRef(uid));
  const userRef = userDocRef(uid);
  const userSnap = await getDoc(userRef);

  // Firestore batches support up to 500 operations; chunk safely for large datasets.
  const existingMap = new Map(existingSnap.docs.map((docSnap) => [docSnap.id, docSnap.ref]));
  const nextIds = new Set(subjects.map((s) => s.id));
  const ops = [];

  for (const [id, ref] of existingMap.entries()) {
    if (!nextIds.has(id)) {
      ops.push({ type: 'delete', ref });
    }
  }

  for (const subject of subjects) {
    const normalized = normalizeSubjectForCloud(subject);
    if (existingMap.has(subject.id)) {
      ops.push({
        type: 'update',
        ref: subjectDocRef(uid, subject.id),
        data: {
          ...normalized,
          updatedAt: serverTimestamp(),
        },
      });
    } else {
      ops.push({
        type: 'set',
        ref: subjectDocRef(uid, subject.id),
        data: {
          ...normalized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }
  }

  for (let i = 0; i < ops.length; i += 450) {
    const chunk = ops.slice(i, i + 450);
    const batch = writeBatch(db);
    for (const op of chunk) {
      if (op.type === 'delete') batch.delete(op.ref);
      else if (op.type === 'update') batch.update(op.ref, op.data);
      else batch.set(op.ref, op.data);
    }
    await batch.commit();
  }

  if (userSnap.exists()) {
    await updateDoc(userRef, {
      target: clampTarget(target),
      updatedAt: serverTimestamp(),
    });
  } else {
    await setDoc(userRef, buildUserProfilePayload(user, target, true));
  }
}
