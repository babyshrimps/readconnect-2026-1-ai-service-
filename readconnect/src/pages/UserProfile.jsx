import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getUserProfile, getFollowersCount, getFollowingCount,
  getFollowingUids, getFollowersUids, isFollowing,
  followUser, unfollowUser, getUserBooks, getUserRecords, getUserTotalMinutes,
} from '../firebase/firestore';

export default function UserProfile() {
  const { uid } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [records, setRecords] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [followState, setFollowState] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [followersList, setFollowersList] = useState([]);
  const [followingList, setFollowingList] = useState([]);
  const [showFollowers, setShowFollowers] = useState(false);
  const [showFollowing, setShowFollowing] = useState(false);

  const isMe = user?.uid === uid;

  useEffect(() => {
    if (!uid) return;
    (async () => {
      setLoading(true);
      const [p, recs, bs, fCount, fgCount, totalMin] = await Promise.all([
        getUserProfile(uid),
        getUserRecords(uid),
        getUserBooks(uid),
        getFollowersCount(uid),
        getFollowingCount(uid),
        getUserTotalMinutes(uid),
      ]);
      setProfile(p);
      setRecords(recs || []);
      setBooks(bs || []);
      setFollowersCount(fCount);
      setFollowingCount(fgCount);
      setTotalMinutes(totalMin);
      if (!isMe && user) {
        const following = await isFollowing(user.uid, uid);
        setFollowState(following);
      }
      const [followerUids, followingUids] = await Promise.all([
        getFollowersUids(uid),
        getFollowingUids(uid),
      ]);
      const followerProfiles = [];
      for (const fuid of followerUids) {
        const fp = await getUserProfile(fuid);
        if (fp) followerProfiles.push(fp);
      }
      setFollowersList(followerProfiles);
      const followingProfiles = [];
      for (const fuid of followingUids) {
        const fp = await getUserProfile(fuid);
        if (fp) followingProfiles.push(fp);
      }
      setFollowingList(followingProfiles);
      setLoading(false);
    })();
  }, [uid, user, isMe]);

  const handleToggleFollow = async () => {
    if (!user || isMe) return;
    if (followState) {
      await unfollowUser(user.uid, uid);
      setFollowState(false);
      setFollowersCount((p) => Math.max(0, p - 1));
    } else {
      await followUser(user.uid, uid);
      setFollowState(true);
      setFollowersCount((p) => p + 1);
    }
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#888' }}>로딩 중...</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div style={styles.container}>
        <button style={styles.backBtn} onClick={() => navigate(-1)}>← 뒤로</button>
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#888' }}>사용자를 찾을 수 없습니다</div>
      </div>
    );
  }

  const currentlyReading = books.filter((b) => b.status === 'reading')[0];
  const doneBooks = books.filter((b) => b.status === 'done');
  const avatarSrc = profile.photoURL || `https://api.dicebear.com/7.x/thumbs/svg?seed=${profile.displayName || 'user'}`;
  const score = Math.min(100, totalMinutes + (profile?.readingTemp || 0));

  return (
    <div style={styles.container}>
      <button style={styles.backBtn} onClick={() => navigate(-1)}>← 뒤로</button>

      <div style={styles.profileCard}>
        <img src={avatarSrc} alt="" style={styles.avatar} />
        <h2 style={styles.nickname}>{profile.displayName || '독서가'}</h2>
        <div style={styles.tempWrap}>
          <span>{score >= 80 ? '🔥' : score >= 50 ? '☀️' : '🌤️'}</span>
          <div style={styles.tempBar}>
            <div style={{ ...styles.tempFill, width: `${score}%` }} />
          </div>
          <span style={styles.tempText}>독서 온도 {score}°C</span>
        </div>

        {!isMe && user && (
          <button
            style={{ ...styles.followBtn, background: followState ? '#888' : '#667eea' }}
            onClick={handleToggleFollow}
          >
            {followState ? '✓ 팔로잉' : '+ 팔로우'}
          </button>
        )}
        {!user && (
          <p style={{ fontSize: '12px', color: '#aaa', marginTop: '8px' }}>로그인 후 팔로우할 수 있습니다</p>
        )}
      </div>

      <div style={styles.statsRow}>
        <div style={styles.statItem}>
          <span style={styles.statNum}>{doneBooks.length}</span>
          <span style={styles.statLabel}>완독</span>
        </div>
        <div style={styles.statItem}>
          <span style={styles.statNum}>{totalMinutes}</span>
          <span style={styles.statLabel}>누적 분</span>
        </div>
        <div style={styles.statItem} onClick={() => setShowFollowers(true)}>
          <span style={{ ...styles.statNum, cursor: 'pointer' }}>{followersCount}</span>
          <span style={styles.statLabel}>팔로워</span>
        </div>
        <div style={styles.statItem} onClick={() => setShowFollowing(true)}>
          <span style={{ ...styles.statNum, cursor: 'pointer' }}>{followingCount}</span>
          <span style={styles.statLabel}>팔로잉</span>
        </div>
      </div>

      {currentlyReading && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>📖 읽고 있는 책</h3>
          <div style={styles.currentBook}>
            {currentlyReading.thumbnail && (
              <img src={currentlyReading.thumbnail} alt={currentlyReading.title} style={styles.bookThumbL} />
            )}
            <div>
              <strong style={styles.bookTitle}>{currentlyReading.title}</strong>
              <p style={styles.authorText}>{(currentlyReading.authors || []).join(', ')}</p>
            </div>
          </div>
        </div>
      )}

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>📚 읽은 책 ({doneBooks.length})</h3>
        {doneBooks.length === 0 ? (
          <p style={styles.emptyText}>아직 완독한 책이 없습니다</p>
        ) : (
          <div style={styles.bookList}>
            {doneBooks.map((b) => (
              <div key={b.id} style={styles.bookItem}>
                <strong style={styles.bookTitle}>{b.title}</strong>
                <p style={styles.authorText}>{(b.authors || []).join(', ')}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>⏱ 최근 독서 기록</h3>
        {records.length === 0 ? (
          <p style={styles.emptyText}>아직 독서 기록이 없습니다</p>
        ) : (
          <div style={styles.recordList}>
            {records.slice(0, 10).map((r) => (
              <div key={r.id} style={styles.recordItem}>
                {r.bookCover && <img src={r.bookCover} alt="" style={styles.bookThumbS} />}
                <div style={styles.recordInfo}>
                  <strong style={styles.recordTitle}>{r.bookTitle}</strong>
                  <span style={styles.recordMeta}>{Math.floor(r.readTimeSeconds / 60)}분{r.readPages ? ` · ${r.readPages}쪽` : ''}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>🆔 사용자 ID</h3>
        <p style={styles.uidText}>{uid}</p>
      </div>

      {showFollowers && (
        <FollowerModal
          title="팔로워"
          list={followersList}
          onClose={() => setShowFollowers(false)}
          onNavigate={(u) => { setShowFollowers(false); navigate(`/user/${u}`); }}
        />
      )}
      {showFollowing && (
        <FollowerModal
          title="팔로잉"
          list={followingList}
          onClose={() => setShowFollowing(false)}
          onNavigate={(u) => { setShowFollowing(false); navigate(`/user/${u}`); }}
        />
      )}
    </div>
  );
}

function FollowerModal({ title, list, onClose, onNavigate }) {
  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h3 style={styles.modalTitle}>{title} ({list.length})</h3>
        {list.length === 0 ? (
          <p style={styles.emptyText}>없음</p>
        ) : (
          <div style={styles.followerList}>
            {list.map((p) => (
              <div key={p.uid} style={styles.followerItem} onClick={() => onNavigate(p.uid)}>
                <img
                  src={p.photoURL || `https://api.dicebear.com/7.x/thumbs/svg?seed=${p.displayName || 'user'}`}
                  alt="" style={styles.followerAvatar}
                />
                <span>{p.displayName || '사용자'}</span>
              </div>
            ))}
          </div>
        )}
        <button style={styles.closeBtn} onClick={onClose}>닫기</button>
      </div>
    </div>
  );
}

const styles = {
  container: { padding: '16px', paddingBottom: '80px', minHeight: '100vh', background: '#f8f9fa' },
  backBtn: { padding: '8px 0', background: 'none', border: 'none', fontSize: '15px', fontWeight: 600, color: '#667eea', cursor: 'pointer', marginBottom: '12px' },
  profileCard: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    padding: '28px 20px', background: '#fff', borderRadius: '14px',
    marginBottom: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  avatar: { width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', marginBottom: '10px' },
  nickname: { fontSize: '20px', fontWeight: 700, color: '#333', marginBottom: '12px' },
  tempWrap: { display: 'flex', alignItems: 'center', gap: '10px', width: '100%', maxWidth: '280px', marginBottom: '12px' },
  tempBar: { flex: 1, height: '10px', background: '#eee', borderRadius: '5px', overflow: 'hidden' },
  tempFill: { height: '100%', background: 'linear-gradient(90deg, #667eea, #764ba2)', borderRadius: '5px', transition: 'width 0.8s ease' },
  tempText: { fontSize: '13px', fontWeight: 600, color: '#666', whiteSpace: 'nowrap' },
  followBtn: {
    padding: '10px 24px', color: '#fff', border: 'none', borderRadius: '20px',
    fontSize: '14px', fontWeight: 600, cursor: 'pointer',
  },
  statsRow: {
    display: 'flex', justifyContent: 'space-around', padding: '16px',
    background: '#fff', borderRadius: '14px', marginBottom: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  statItem: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' },
  statNum: { fontSize: '18px', fontWeight: 700, color: '#667eea' },
  statLabel: { fontSize: '11px', color: '#888' },
  section: {
    background: '#fff', borderRadius: '14px', padding: '16px',
    marginBottom: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  sectionTitle: { fontSize: '15px', fontWeight: 600, marginBottom: '12px', color: '#444' },
  currentBook: { display: 'flex', gap: '12px', alignItems: 'center' },
  bookThumbL: { width: '50px', height: '72px', borderRadius: '6px', objectFit: 'cover' },
  bookTitle: { fontSize: '14px', color: '#333' },
  authorText: { fontSize: '12px', color: '#888', margin: '2px 0 0' },
  bookList: { display: 'flex', flexDirection: 'column', gap: '8px' },
  bookItem: { padding: '8px 0', borderBottom: '1px solid #f5f5f5' },
  bookThumbS: { width: '36px', height: '50px', borderRadius: '4px', objectFit: 'cover' },
  recordList: { display: 'flex', flexDirection: 'column', gap: '8px' },
  recordItem: { display: 'flex', gap: '10px', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f5f5f5' },
  recordInfo: { flex: 1, display: 'flex', flexDirection: 'column', gap: '2px' },
  recordTitle: { fontSize: '13px', color: '#333' },
  recordMeta: { fontSize: '11px', color: '#aaa' },
  emptyText: { fontSize: '13px', color: '#aaa', textAlign: 'center', padding: '12px' },
  uidText: { fontSize: '12px', color: '#aaa', wordBreak: 'break-all' },
  modalOverlay: {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    background: 'rgba(0,0,0,0.4)', zIndex: 300,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  modal: {
    background: '#fff', borderRadius: '16px', padding: '20px',
    width: '300px', maxHeight: '400px', overflow: 'auto',
  },
  modalTitle: { fontSize: '16px', fontWeight: 700, marginBottom: '12px', color: '#333' },
  followerList: { display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '12px' },
  followerItem: { display: 'flex', alignItems: 'center', gap: '10px', padding: '6px 0', cursor: 'pointer' },
  followerAvatar: { width: '32px', height: '32px', borderRadius: '50%' },
  closeBtn: {
    width: '100%', padding: '10px', background: '#667eea', color: '#fff',
    border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: 600, cursor: 'pointer',
  },
};
