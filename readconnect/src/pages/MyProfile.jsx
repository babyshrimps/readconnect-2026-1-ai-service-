import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { getUserProfile, getStreaks, updateReadingTemp } from '../firebase/firestore';
import { uploadProfileImage } from '../firebase/storage';
import { useNavigate } from 'react-router-dom';
import { logOut } from '../firebase/auth';
const MOCK_BADGES = [
  { id: 1, name: '첫 독서', icon: '🌱', desc: '첫 독서 기록 완료', earned: true },
  { id: 2, name: '3일 연속', icon: '🔥', desc: '3일 연속 독서 성공', earned: true },
  { id: 3, name: '7일 연속', icon: '⭐', desc: '7일 연속 독서 성공', earned: true },
  { id: 4, name: '새벽의 독서가', icon: '🌅', desc: '오전 6시 전 독서', earned: false },
  { id: 5, name: '다독가', icon: '📚', desc: '누적 10권 완독', earned: false },
  { id: 6, name: '밤샘 독서', icon: '🌙', desc: '밤 12시 이후 독서', earned: false },
  { id: 7, name: '한 달 완독', icon: '🏅', desc: '30일 연속 독서', earned: false },
  { id: 8, name: '문장 수집가', icon: '✍️', desc: '문장 스캔 50회', earned: false },
  { id: 9, name: '인싸 독서가', icon: '🤝', desc: '응원 100회 받기', earned: false },
  { id: 10, name: '챌린저', icon: '🏆', desc: '챌린지 5개 참여', earned: true },
];

export default function MyProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [streaks, setStreaks] = useState([]);
  const [nickname, setNickname] = useState('');
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarSrc, setAvatarSrc] = useState('');
  const [showSettings, setShowSettings] = useState(null);
  const [notifEnabled, setNotifEnabled] = useState(() => localStorage.getItem('rc_notif_enabled') !== 'false');
  const fileRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [p, s] = await Promise.all([
        getUserProfile(user.uid),
        getStreaks(user.uid),
      ]);
      setProfile(p);
      setStreaks(s);
      setNickname(p?.displayName || user.displayName || '독서가');
      setAvatarSrc(user.photoURL || `https://api.dicebear.com/7.x/thumbs/svg?seed=${user.displayName || 'user'}`);
    })();
  }, [user]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    try {
      const url = await uploadProfileImage(user.uid, file);
      setAvatarSrc(url);
      await updateReadingTemp(user.uid, 2);
    } catch (err) {
      console.error('Upload failed', err);
    } finally {
      setUploading(false);
    }
  };

  const score = Math.min(100, (profile?.totalMinutes || 0) + streaks.length * 5 + (profile?.temperature || 0));

  return (
    <div style={styles.container}>
      <div style={styles.profileCard}>
        <div style={styles.avatarWrap} onClick={() => fileRef.current?.click()}>
          <img src={avatarSrc} alt="" style={styles.avatar} />
          <div style={styles.avatarOverlay}>
            {uploading ? '⏳' : '📷'}
          </div>
        </div>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />

        {editing ? (
          <div style={styles.editRow}>
            <input
              style={styles.editInput}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
            <button style={styles.saveBtn} onClick={() => setEditing(false)}>저장</button>
          </div>
        ) : (
          <h2 style={styles.nickname} onClick={() => setEditing(true)}>
            {nickname} ✏️
          </h2>
        )}

        <div style={styles.tempWrap}>
          <div style={styles.tempIcon}>
            {score >= 80 ? '🔥' : score >= 50 ? '☀️' : score >= 20 ? '🌤️' : '🌱'}
          </div>
          <div style={styles.tempBar}>
            <div style={{ ...styles.tempFill, width: `${score}%` }} />
          </div>
          <span style={styles.tempText}>독서 온도 {score}°C</span>
        </div>
      </div>

      <div style={styles.statsRow}>
        <div style={styles.statItem}>
          <span style={styles.statNum}>{profile?.totalMinutes || 0}</span>
          <span style={styles.statLabel}>누적 분</span>
        </div>
        <div style={styles.statItem}>
          <span style={styles.statNum}>{streaks.length}</span>
          <span style={styles.statLabel}>독서 일수</span>
        </div>
        <div style={styles.statItem}>
          <span style={styles.statNum}>{score}</span>
          <span style={styles.statLabel}>온도</span>
        </div>
        <div style={styles.statItem}>
          <span style={styles.statNum}>{MOCK_BADGES.filter((b) => b.earned).length}</span>
          <span style={styles.statLabel}>배지</span>
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>🏅 배지 컬렉션 ({MOCK_BADGES.filter(b => b.earned).length}/{MOCK_BADGES.length})</h3>
        <div style={styles.badgeGrid}>
          {MOCK_BADGES.map((badge) => (
            <div
              key={badge.id}
              style={{
                ...styles.badgeItem,
                opacity: badge.earned ? 1 : 0.3,
                filter: badge.earned ? 'none' : 'grayscale(1)',
              }}
              title={badge.desc}
            >
              <span style={styles.badgeIcon}>{badge.icon}</span>
              <span style={styles.badgeName}>{badge.name}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>⚙️ 설정</h3>
        <div style={styles.menuItem} onClick={() => setShowSettings('account')}>
          <span style={styles.menuIcon}>👤</span>
          <div style={styles.menuInfo}>
            <span style={styles.menuLabel}>계정 관리</span>
            <span style={styles.menuDesc}>로그인 정보, 알림 설정, 로그아웃</span>
          </div>
          <span style={styles.menuArrow}>›</span>
        </div>
        <div style={styles.menuItem} onClick={() => setShowSettings('app')}>
          <span style={styles.menuIcon}>ℹ️</span>
          <div style={styles.menuInfo}>
            <span style={styles.menuLabel}>앱 정보</span>
            <span style={styles.menuDesc}>버전 1.0.0</span>
          </div>
          <span style={styles.menuArrow}>›</span>
        </div>
      </div>

      {showSettings === 'account' && (
        <div style={styles.modalOverlay} onClick={() => setShowSettings(null)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h3 style={styles.modalTitle}>👤 계정 관리</h3>
            <div style={styles.modalField}>
              <span style={styles.modalLabel}>로그인 방식</span>
              <span style={styles.modalValue}>{user?.uid === 'demo-user' ? '🛠️ 데모 모드' : 'Google'}</span>
            </div>
            {user?.email && user?.uid !== 'demo-user' && (
              <div style={styles.modalField}>
                <span style={styles.modalLabel}>이메일</span>
                <span style={styles.modalValue}>{user.email}</span>
              </div>
            )}
            <div style={styles.modalField}>
              <span style={styles.modalLabel}>사용자 ID</span>
              <span style={{ ...styles.modalValue, fontSize: '11px', wordBreak: 'break-all' }}>{user?.uid}</span>
            </div>
            <div style={{ ...styles.modalField, borderBottom: 'none' }}>
              <span style={styles.modalLabel}>🔔 알림</span>
              <label style={styles.toggleWrap}>
                <input
                  type="checkbox"
                  checked={notifEnabled}
                  onChange={() => {
                    const next = !notifEnabled;
                    setNotifEnabled(next);
                    localStorage.setItem('rc_notif_enabled', String(next));
                  }}
                />
                <span style={styles.toggleLabel}>{notifEnabled ? '켜짐' : '꺼짐'}</span>
              </label>
            </div>
            <button style={styles.logoutBtn} onClick={async () => { await logOut(); navigate('/'); }}>
              로그아웃
            </button>
            <button style={styles.closeBtn} onClick={() => setShowSettings(null)}>닫기</button>
          </div>
        </div>
      )}

      {showSettings === 'app' && (
        <div style={styles.modalOverlay} onClick={() => setShowSettings(null)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h3 style={styles.modalTitle}>ℹ️ 앱 정보</h3>
            <p style={styles.modalText}>ReadConnect v1.0.0</p>
            <p style={styles.modalSubtext}>함께 만드는 독서 습관</p>
            <button style={styles.closeBtn} onClick={() => setShowSettings(null)}>닫기</button>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { padding: '16px', paddingBottom: '80px', minHeight: '100vh', background: '#f8f9fa' },
  profileCard: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    padding: '28px 20px', background: '#fff', borderRadius: '14px',
    marginBottom: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  avatarWrap: { position: 'relative', cursor: 'pointer', marginBottom: '10px' },
  avatar: { width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover' },
  avatarOverlay: {
    position: 'absolute', bottom: 0, right: 0,
    width: '28px', height: '28px', borderRadius: '50%',
    background: '#667eea', color: '#fff',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '14px', boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
  },
  editRow: { display: 'flex', gap: '8px', marginBottom: '14px', width: '100%', maxWidth: '250px' },
  editInput: {
    flex: 1, padding: '8px 12px', fontSize: '15px', border: '2px solid #e0e0e0',
    borderRadius: '8px', textAlign: 'center',
  },
  saveBtn: {
    padding: '8px 16px', background: '#667eea', color: '#fff', border: 'none',
    borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
  },
  nickname: { fontSize: '20px', fontWeight: 700, color: '#333', marginBottom: '14px', cursor: 'pointer' },
  tempWrap: { display: 'flex', alignItems: 'center', gap: '10px', width: '100%', maxWidth: '280px' },
  tempIcon: { fontSize: '24px' },
  tempBar: { flex: 1, height: '10px', background: '#eee', borderRadius: '5px', overflow: 'hidden' },
  tempFill: { height: '100%', background: 'linear-gradient(90deg, #667eea, #764ba2)', borderRadius: '5px', transition: 'width 0.8s ease' },
  tempText: { fontSize: '13px', fontWeight: 600, color: '#666', whiteSpace: 'nowrap' },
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
  badgeGrid: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px' },
  badgeItem: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', cursor: 'pointer' },
  badgeIcon: { fontSize: '26px' },
  badgeName: { fontSize: '9px', fontWeight: 600, color: '#555', textAlign: 'center' },
  menuItem: {
    display: 'flex', alignItems: 'center', gap: '12px',
    padding: '14px 0', borderBottom: '1px solid #f5f5f5', cursor: 'pointer',
  },
  menuIcon: { fontSize: '20px', width: '28px', textAlign: 'center' },
  menuInfo: { flex: 1 },
  menuLabel: { display: 'block', fontSize: '14px', color: '#333' },
  menuDesc: { display: 'block', fontSize: '11px', color: '#aaa' },
  menuArrow: { fontSize: '20px', color: '#ccc' },
  modalOverlay: {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    background: 'rgba(0,0,0,0.4)', zIndex: 300,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  modal: {
    background: '#fff', borderRadius: '16px', padding: '24px',
    width: '320px', maxWidth: '90%',
  },
  modalTitle: { fontSize: '16px', fontWeight: 700, marginBottom: '16px', color: '#333' },
  modalField: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '10px 0', borderBottom: '1px solid #f0f0f0',
  },
  modalLabel: { fontSize: '13px', color: '#666' },
  modalValue: { fontSize: '13px', color: '#333', fontWeight: 600 },
  toggleWrap: { display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' },
  toggleLabel: { fontSize: '13px', color: '#667eea', fontWeight: 600 },
  modalText: { fontSize: '15px', color: '#333', textAlign: 'center', marginBottom: '4px' },
  modalSubtext: { fontSize: '13px', color: '#888', textAlign: 'center', marginBottom: '16px' },
  logoutBtn: {
    width: '100%', padding: '12px', marginTop: '16px',
    background: '#e74c3c', color: '#fff', border: 'none',
    borderRadius: '10px', fontSize: '14px', fontWeight: 600, cursor: 'pointer',
  },
  closeBtn: {
    width: '100%', padding: '12px', marginTop: '8px',
    background: '#f0f0f0', color: '#666', border: 'none',
    borderRadius: '10px', fontSize: '14px', fontWeight: 600, cursor: 'pointer',
  },
};
