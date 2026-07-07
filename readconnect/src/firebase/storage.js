import { hasFirebaseConfig } from './config';

let storage, ref, uploadBytes, getDownloadURL;

if (hasFirebaseConfig) {
  const firebaseStorage = await import('firebase/storage');
  const app = (await import('./config')).default;
  storage = firebaseStorage.getStorage(app);
  ref = firebaseStorage.ref;
  uploadBytes = firebaseStorage.uploadBytes;
  getDownloadURL = firebaseStorage.getDownloadURL;
}

export const uploadProfileImage = async (uid, file) => {
  if (!storage || !ref || !uploadBytes || !getDownloadURL) {
    return URL.createObjectURL(file);
  }
  const storageRef = ref(storage, `profiles/${uid}/${Date.now()}_${file.name}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
};
