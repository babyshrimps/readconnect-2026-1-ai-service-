import { hasFirebaseConfig } from './config';

let db;
let collection, addDoc, query, orderBy, onSnapshot, doc, setDoc, getDoc, getDocs, where, updateDoc, increment, serverTimestamp, limit;

if (hasFirebaseConfig) {
  const f = await import('firebase/firestore');
  const app = (await import('./config')).default;
  db = f.getFirestore(app);
  collection = f.collection;
  addDoc = f.addDoc;
  query = f.query;
  orderBy = f.orderBy;
  onSnapshot = f.onSnapshot;
  doc = f.doc;
  setDoc = f.setDoc;
  getDoc = f.getDoc;
  getDocs = f.getDocs;
  where = f.where;
  updateDoc = f.updateDoc;
  increment = f.increment;
  serverTimestamp = f.serverTimestamp;
  limit = f.limit;
}

const isDemo = !hasFirebaseConfig;

/* ───────────── Mock store ───────────── */
const M = {
  users: {}, feeds: [], feedId: 0, feedSubs: [], follows: [],
  records: {}, books: {}, challengeAttendance: {},
};

const initMockData = () => {
  const demoUid = 'demo-user';
  if (!M.users[demoUid]) {
    M.users[demoUid] = { uid: demoUid, displayName: '독서가', photoURL: '', readingTemp: 42, totalMinutes: 320 };
    M.records[demoUid] = [
      { id: 'r1', bookTitle: '시대예보: 핵개인의 시대', bookCover: 'http://books.google.com/books/content?id=1', readTimeSeconds: 1800, readPages: 15, timestamp: new Date(Date.now() - 86400000) },
      { id: 'r2', bookTitle: '트렌드 코리아 2025', bookCover: 'http://books.google.com/books/content?id=2', readTimeSeconds: 2400, readPages: 20, timestamp: new Date(Date.now() - 172800000) },
      { id: 'r3', bookTitle: '사피엔스', bookCover: 'http://books.google.com/books/content?id=3', readTimeSeconds: 3600, readPages: 30, timestamp: new Date() },
    ];
    M.books[demoUid] = [
      { id: 'bk1', bookId: 'b1', title: '시대예보: 핵개인의 시대', authors: ['송길영'], thumbnail: '', isbn: '', status: 'done' },
      { id: 'bk2', bookId: 'b2', title: '트렌드 코리아 2025', authors: ['김난도'], thumbnail: '', isbn: '', status: 'done' },
      { id: 'bk3', bookId: 'b3', title: '사피엔스', authors: ['유발 하라리'], thumbnail: '', isbn: '', status: 'reading' },
    ];
  }

  const demoUid2 = 'demo-user2';
  if (!M.users[demoUid2]) {
    M.users[demoUid2] = { uid: demoUid2, displayName: '책읽는고양이', photoURL: '', readingTemp: 68, totalMinutes: 580 };
    M.records[demoUid2] = [
      { id: 'r4', bookTitle: '코스모스', bookCover: '', readTimeSeconds: 5400, readPages: 45, timestamp: new Date() },
      { id: 'r5', bookTitle: '이것이 자바다', bookCover: '', readTimeSeconds: 7200, readPages: 60, timestamp: new Date(Date.now() - 86400000) },
    ];
    M.books[demoUid2] = [
      { id: 'bk4', bookId: 'b4', title: '코스모스', authors: ['칼 세이건'], thumbnail: '', isbn: '', status: 'reading' },
      { id: 'bk5', bookId: 'b5', title: '이것이 자바다', authors: ['신용권'], thumbnail: '', isbn: '', status: 'done' },
    ];
  }

  const demoUid3 = 'demo-user3';
  if (!M.users[demoUid3]) {
    M.users[demoUid3] = { uid: demoUid3, displayName: '밤샘독서가', photoURL: '', readingTemp: 55, totalMinutes: 420 };
    M.records[demoUid3] = [
      { id: 'r6', bookTitle: '7년의 밤', bookCover: '', readTimeSeconds: 4800, readPages: 40, timestamp: new Date() },
    ];
    M.books[demoUid3] = [
      { id: 'bk6', bookId: 'b6', title: '7년의 밤', authors: ['정유정'], thumbnail: '', isbn: '', status: 'reading' },
    ];
  }

  if (M.feeds.length === 0) {
    M.feeds.push(
      { id: 'f1', uid: demoUid, authorName: '독서가', authorPhoto: '', type: 'RECORD', content: '시대예보: 핵개인의 시대 - 30분 읽음', bookTitle: '시대예보: 핵개인의 시대', bookCover: '', likes: 3, timestamp: new Date() },
      { id: 'f2', uid: demoUid2, authorName: '책읽는고양이', authorPhoto: '', type: 'COMPLETE', content: '코스모스 완독!', bookTitle: '코스모스', bookCover: '', likes: 7, timestamp: new Date(Date.now() - 3600000) },
      { id: 'f3', uid: demoUid3, authorName: '밤샘독서가', authorPhoto: '', type: 'RECORD', content: '7년의 밤 - 40분 읽음', bookTitle: '7년의 밤', bookCover: '', likes: 1, timestamp: new Date(Date.now() - 7200000) },
    );
  }

  M.follows.push(
    { followerUid: demoUid, followingUid: demoUid2 },
    { followerUid: demoUid, followingUid: demoUid3 },
    { followerUid: demoUid2, followingUid: demoUid },
    { followerUid: demoUid3, followingUid: demoUid },
  );
};
initMockData();

const notifyFeedSubs = () => {
  M.feedSubs.forEach((cb) => cb([...M.feeds]));
};

/* ───────────── USERS ───────────── */
export const saveUserProfile = async (user) => {
  if (!isDemo && doc && getDoc && setDoc) {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: user.displayName || '독서가',
        photoURL: user.photoURL || '',
        readingTemp: 0,
        createdAt: serverTimestamp(),
      });
    }
    return ref;
  }
  if (!M.users[user.uid]) {
    M.users[user.uid] = { uid: user.uid, displayName: user.displayName || '독서가', photoURL: user.photoURL || '', readingTemp: 0 };
  }
};

export const getUserProfile = async (uid) => {
  if (!isDemo && doc && getDoc) {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  }
  return M.users[uid] || null;
};

export const updateTotalMinutes = async (uid, minutes) => {
  if (!isDemo && doc && updateDoc && increment) {
    const ref = doc(db, 'users', uid);
    await updateDoc(ref, { readingTemp: increment(minutes) });
    return;
  }
  if (M.users[uid]) M.users[uid].readingTemp = (M.users[uid].readingTemp || 0) + minutes;
};

export const updateReadingTemp = async (uid, delta) => {
  if (!isDemo && doc && updateDoc && increment) {
    const ref = doc(db, 'users', uid);
    await updateDoc(ref, { readingTemp: increment(delta) });
    return;
  }
  if (M.users[uid]) M.users[uid].readingTemp = (M.users[uid].readingTemp || 0) + delta;
};

/* ───────────── RECORDS (subcollection: users/{uid}/records) ───────────── */
export const addRecord = async (uid, data) => {
  if (!isDemo && addDoc && collection) {
    return addDoc(collection(db, 'users', uid, 'records'), {
      ...data,
      timestamp: serverTimestamp(),
    });
  }
  const r = { id: String(Date.now()), ...data, timestamp: new Date() };
  if (!M.records[uid]) M.records[uid] = [];
  M.records[uid].push(r);
  return r;
};

export const getUserRecords = async (uid) => {
  if (!isDemo && collection && getDocs && query && orderBy) {
    const q = query(
      collection(db, 'users', uid, 'records'),
      orderBy('timestamp', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  return M.records[uid] || [];
};

/* ───────────── FEEDS ───────────── */
export const addFeed = async (feedData) => {
  const entry = {
    uid: feedData.uid,
    authorName: feedData.authorName || '독서가',
    authorPhoto: feedData.authorPhoto || '',
    type: feedData.type || 'RECORD',
    content: feedData.content || '',
    bookTitle: feedData.bookTitle || '',
    bookCover: feedData.bookCover || '',
    likes: 0,
    timestamp: serverTimestamp ? serverTimestamp() : new Date(),
  };

  if (!isDemo && addDoc && collection) {
    return addDoc(collection(db, 'feeds'), entry);
  }
  const mock = { id: String(++M.feedId), ...entry, timestamp: new Date() };
  M.feeds = [mock, ...M.feeds];
  notifyFeedSubs();
  return mock;
};

export const subscribeFeeds = (callback, filterUids = null) => {
  if (!isDemo && collection && query && orderBy && onSnapshot) {
    let q = query(collection(db, 'feeds'), orderBy('timestamp', 'desc'), limit(20));
    if (filterUids?.length) {
      q = query(q, where('uid', 'in', filterUids));
    }
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }
  let data = [...M.feeds];
  if (filterUids?.length) data = data.filter((f) => filterUids.includes(f.uid));
  callback(data);
  M.feedSubs.push(callback);
  return () => {
    const idx = M.feedSubs.indexOf(callback);
    if (idx >= 0) M.feedSubs.splice(idx, 1);
  };
};

export const likeFeed = async (feedId) => {
  if (!isDemo && doc && updateDoc && increment) {
    await updateDoc(doc(db, 'feeds', feedId), { likes: increment(1) });
    return;
  }
  const feed = M.feeds.find((f) => f.id === feedId);
  if (feed) { feed.likes = (feed.likes || 0) + 1; notifyFeedSubs(); }
};

/* ───────────── FOLLOWS ───────────── */
export const followUser = async (followerUid, followingUid) => {
  const key = `${followerUid}_${followingUid}`;
  if (!isDemo && setDoc && doc) {
    await setDoc(doc(db, 'follows', key), {
      followerUid, followingUid, createdAt: serverTimestamp(),
    });
    return;
  }
  if (!M.follows.find((f) => f.followerUid === followerUid && f.followingUid === followingUid)) {
    M.follows.push({ followerUid, followingUid });
  }
};

export const unfollowUser = async (followerUid, followingUid) => {
  const key = `${followerUid}_${followingUid}`;
  if (!isDemo && doc && updateDoc) {
    await updateDoc(doc(db, 'follows', key), { deletedAt: serverTimestamp() });
    return;
  }
  M.follows = M.follows.filter((f) => !(f.followerUid === followerUid && f.followingUid === followingUid));
};

export const getFollowingUids = async (uid) => {
  if (!isDemo && collection && getDocs && query && where) {
    const q = query(collection(db, 'follows'), where('followerUid', '==', uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data().followingUid);
  }
  return M.follows.filter((f) => f.followerUid === uid).map((f) => f.followingUid);
};

export const getFollowersCount = async (uid) => {
  if (!isDemo && collection && getDocs && query && where) {
    const q = query(collection(db, 'follows'), where('followingUid', '==', uid));
    const snap = await getDocs(q);
    return snap.size;
  }
  return M.follows.filter((f) => f.followingUid === uid).length;
};

export const getFollowingCount = async (uid) => {
  const uids = await getFollowingUids(uid);
  return uids.length;
};

export const isFollowing = async (followerUid, targetUid) => {
  if (!followerUid || !targetUid) return false;
  if (!isDemo && collection && getDocs && query && where) {
    const q = query(collection(db, 'follows'), where('followerUid', '==', followerUid), where('followingUid', '==', targetUid));
    const snap = await getDocs(q);
    return !snap.empty;
  }
  return M.follows.some((f) => f.followerUid === followerUid && f.followingUid === targetUid);
};

export const getFollowersUids = async (uid) => {
  if (!isDemo && collection && getDocs && query && where) {
    const q = query(collection(db, 'follows'), where('followingUid', '==', uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data().followerUid);
  }
  return M.follows.filter((f) => f.followingUid === uid).map((f) => f.followerUid);
};

/* ───────────── CHALLENGE ATTENDANCE ───────────── */
export const markChallengeAttendance = async (uid, challengeId) => {
  const today = new Date().toISOString().split('T')[0];
  const key = `${uid}_${challengeId}_${today}`;
  if (!isDemo && setDoc && doc) {
    const ref = doc(db, 'challengeAttendance', key);
    await setDoc(ref, { uid, challengeId, date: today, createdAt: serverTimestamp() });
    return;
  }
  if (!M.challengeAttendance) M.challengeAttendance = {};
  if (!M.challengeAttendance[challengeId]) M.challengeAttendance[challengeId] = {};
  if (!M.challengeAttendance[challengeId][uid]) M.challengeAttendance[challengeId][uid] = [];
  if (!M.challengeAttendance[challengeId][uid].includes(today)) {
    M.challengeAttendance[challengeId][uid].push(today);
  }
};

export const getChallengeAttendanceCount = async (challengeId, uid) => {
  if (!isDemo && collection && getDocs && query && where) {
    const q = query(collection(db, 'challengeAttendance'), where('challengeId', '==', challengeId), where('uid', '==', uid));
    const snap = await getDocs(q);
    return snap.size;
  }
  return (M.challengeAttendance?.[challengeId]?.[uid]?.length) || 0;
};

export const getChallengeAttendanceRanking = async (challengeId, memberUids) => {
  const results = [];
  for (const uid of memberUids) {
    const count = await getChallengeAttendanceCount(challengeId, uid);
    results.push({ uid, count });
  }
  results.sort((a, b) => b.count - a.count);
  return results;
};

/* ───────────── CHALLENGES ───────────── */
export const createChallenge = async (data) => {
  const entry = {
    title: data.title,
    description: data.description || '',
    goalType: data.goalType || 'TIME',
    targetValue: data.targetValue || 0,
    isPublic: data.isPublic ?? true,
    startDate: data.startDate || new Date(),
    endDate: data.endDate || null,
    createdAt: serverTimestamp ? serverTimestamp() : new Date(),
  };
  if (!isDemo && addDoc && collection) {
    return addDoc(collection(db, 'challenges'), entry);
  }
  return { id: 'mock-ch', ...entry };
};

export const joinChallenge = async (challengeId, uid) => {
  if (!isDemo && setDoc && doc) {
    await setDoc(doc(db, 'challenges', challengeId, 'members', uid), {
      uid, progress: 0, joinedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'challenges', challengeId), { memberCount: increment(1) });
    return;
  }
};

export const getChallengeMembers = async (challengeId) => {
  if (!isDemo && collection && getDocs) {
    const snap = await getDocs(collection(db, 'challenges', challengeId, 'members'));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  return [];
};

export const subscribeChallenge = (challengeId, callback) => {
  if (!isDemo && doc && onSnapshot) {
    return onSnapshot(doc(db, 'challenges', challengeId), (snap) => {
      if (snap.exists()) callback({ id: snap.id, ...snap.data() });
    });
  }
  return () => {};
};

/* ───────────── BOOKS (flat library) ───────────── */
export const addBookToLibrary = async (uid, book, status = 'reading') => {
  const key = `${uid}_${book.id}`;
  const data = {
    uid, bookId: book.id, title: book.title,
    authors: book.authors || [], thumbnail: book.thumbnail || '',
    isbn: book.isbn || '', status, addedAt: serverTimestamp ? serverTimestamp() : new Date(),
  };
  if (!isDemo && setDoc && doc && getDoc) {
    const ref = doc(db, 'books', key);
    const existing = await getDoc(ref);
    if (!existing.exists()) await setDoc(ref, data);
    else if (existing.data().status !== status) await updateDoc(ref, { status });
    return ref;
  }
  if (!M.books[uid]) M.books[uid] = [];
  const idx = M.books[uid].findIndex((b) => b.bookId === book.id);
  if (idx === -1) M.books[uid].push({ id: key, ...data, addedAt: new Date() });
  else M.books[uid][idx].status = status;
};

export const getUserBooks = async (uid, statusFilter) => {
  if (!isDemo && collection && getDocs && query && where) {
    let q = query(collection(db, 'books'), where('uid', '==', uid));
    if (statusFilter) q = query(q, where('status', '==', statusFilter));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  const books = M.books[uid] || [];
  if (statusFilter) return books.filter((b) => b.status === statusFilter);
  return books;
};

export const getUserTotalMinutes = async (uid) => {
  if (!isDemo) {
    const user = await getUserProfile(uid);
    return user?.totalMinutes || 0;
  }
  const records = M.records[uid] || [];
  return records.reduce((sum, r) => sum + Math.floor(r.readTimeSeconds / 60), 0);
};

/* ───────────── STREAKS ───────────── */
export const markStreak = async (uid) => {
  const today = new Date().toISOString().split('T')[0];
  const key = `${uid}_${today}`;
  if (!isDemo && setDoc && doc && getDoc) {
    const ref = doc(db, 'streaks', key);
    if (!(await getDoc(ref)).exists()) await setDoc(ref, { uid, date: today, createdAt: serverTimestamp() });
    return;
  }
};

export const getStreaks = async (uid) => {
  if (!isDemo && collection && getDocs && query && where) {
    const q = query(collection(db, 'streaks'), where('uid', '==', uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data().date);
  }
  return [];
};
