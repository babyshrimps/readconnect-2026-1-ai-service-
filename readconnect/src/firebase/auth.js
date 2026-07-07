import { hasFirebaseConfig } from './config';

let auth;
let provider;
let signInWithPopupFn;
let signOutFn;
let onAuthStateChangedFn;

if (hasFirebaseConfig) {
  const {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged,
  } = await import('firebase/auth');
  const app = (await import('./config')).default;
  auth = getAuth(app);
  provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  signInWithPopupFn = signInWithPopup;
  signOutFn = signOut;
  onAuthStateChangedFn = onAuthStateChanged;
}

const DEMO_USER = {
  uid: 'demo-user',
  displayName: '독서가',
  email: 'demo@readconnect.app',
  photoURL: '',
};

let demoLoggedIn = false;

const listeners = [];

const notify = (user) => {
  listeners.forEach((cb) => { try { cb(user); } catch {} });
};

export const signInWithGoogle = async () => {
  if (!auth || !signInWithPopupFn || !provider) {
    throw new Error('Firebase가 설정되지 않았습니다. .env 파일에 Firebase 설정을 추가해주세요.');
  }
  const result = await signInWithPopupFn(auth, provider);
  return result.user;
};

export const signInDemo = () => {
  demoLoggedIn = true;
  notify(DEMO_USER);
  return DEMO_USER;
};

export const logOut = async () => {
  if (auth && signOutFn) {
    try { await signOutFn(auth); } catch {}
  }
  demoLoggedIn = false;
  notify(null);
};

export const onAuthChange = (callback) => {
  listeners.push(callback);
  if (!auth || !onAuthStateChangedFn) {
    callback(demoLoggedIn ? DEMO_USER : null);
    return () => {
      const idx = listeners.indexOf(callback);
      if (idx >= 0) listeners.splice(idx, 1);
    };
  }
  const unsub = onAuthStateChangedFn(auth, (firebaseUser) => {
    if (firebaseUser) {
      callback({
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName || '사용자',
        email: firebaseUser.email,
        photoURL: firebaseUser.photoURL || '',
      });
    } else {
      callback(demoLoggedIn ? DEMO_USER : null);
    }
  });
  return () => {
    unsub();
    const idx = listeners.indexOf(callback);
    if (idx >= 0) listeners.splice(idx, 1);
  };
};
