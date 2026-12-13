// Conta Google e progresso na nuvem (Firebase). Carregado só quando a conta é usada.
import { initializeApp } from 'firebase/app';
import {
  browserPopupRedirectResolver, connectAuthEmulator, GoogleAuthProvider, indexedDBLocalPersistence,
  initializeAuth, signInWithPopup, signOut,
} from 'firebase/auth';
import { connectFirestoreEmulator, doc, getFirestore, runTransaction, serverTimestamp } from 'firebase/firestore/lite';
import { exportProgress, readCopy } from '../backup';
import type { Progress } from '../storage';
import { merge, stable, type Shared } from './merge';

// Estes valores são públicos por natureza; quem protege os dados são as regras em firestore.rules.
const app = initializeApp({
  projectId: 'meu-estudo-musical',
  appId: '1:929652862461:web:0c9f21e96565d528487d94',
  apiKey: 'AIzaSyBHdha0y1VlS_LgXzsunhwOTs3H31OfYwk',
  authDomain: 'meu-estudo-musical.firebaseapp.com',
});
const auth = initializeAuth(app, { persistence: indexedDBLocalPersistence, popupRedirectResolver: browserPopupRedirectResolver });
const db = getFirestore(app);
if (import.meta.env.VITE_EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8085);
}

export interface Account { uid: string; email: string }
const now = (): Account | null => auth.currentUser && { uid: auth.currentUser.uid, email: auth.currentUser.email ?? '' };

export async function account(): Promise<Account | null> {
  await auth.authStateReady();
  return now();
}

export async function signIn(): Promise<Account> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithPopup(auth, provider);
  return now()!;
}

export const leave = (): Promise<void> => signOut(auth);

/** Junta com o que está na conta e grava lá. Devolve o resultado. */
export const exchange = (uid: string, base: Shared, mine: Shared): Promise<Shared> =>
  runTransaction(db, async (t) => {
    const ref = doc(db, 'progress', uid);
    const snap = await t.get(ref);
    let theirs: Shared = {};
    if (snap.exists()) {
      const copy = readCopy(String(snap.get('data')));
      if (!copy) throw new Error('cópia ilegível'); // não grava por cima do que não entendeu
      theirs = copy.progress;
    }
    const all = merge(base, mine, theirs);
    if (!snap.exists() || stable(all) !== stable(theirs))
      t.set(ref, { data: exportProgress(all as Progress, new Date()), rev: Number(snap.get('rev') ?? 0) + 1, at: serverTimestamp() });
    return all;
  });
