import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUserProfile, getChallengeAttendanceCount } from '../firebase/firestore';

const THEMES = ['전체', '🌅 습관', '📚 완독', '🌙 밤샘', '☀️ 자기계발'];
const LEVELS = ['전체', '🌱 입문', '⚡ 도전', '🔥 고수'];

let nextId = 100;

const INITIAL_CHALLENGES = [
  { id: 1, title: '도파민 디톡스단', desc: '매일 30분 책 읽고 인증하기', members: 128, maxMembers: 200, unit: '분', goal: 30, color: '#667eea', theme: '습관', level: '도전', password: '', creator: 'system' },
  { id: 2, title: '새벽 독서 모임', desc: '매일 아침 6시, 15분 읽기', members: 74, maxMembers: 100, unit: '분', goal: 15, color: '#f093fb', theme: '밤샘', level: '입문', password: '', creator: 'system' },
  { id: 3, title: '한 달 3권 완독', desc: '11월 한 달간 3권 완독하기', members: 243, maxMembers: 300, unit: '권', goal: 3, color: '#4facfe', theme: '완독', level: '고수', password: '', creator: 'system' },
  { id: 4, title: '저녁 10시 독서', desc: '밤 10시에 15분 챌린지', members: 56, maxMembers: 80, unit: '분', goal: 15, color: '#43e97b', theme: '밤샘', level: '입문', password: '', creator: 'system' },
  { id: 5, title: '자기계발 30일', desc: '30일간 자기계발서 읽기', members: 189, maxMembers: 250, unit: '일', goal: 30, color: '#fa8231', theme: '자기계발', level: '도전', password: '', creator: 'system' },
  { id: 6, title: '점심시간 독서', desc: '매일 점심 20분 읽기', members: 92, maxMembers: 120, unit: '분', goal: 20, color: '#2ed573', theme: '습관', level: '입문', password: '', creator: 'system' },
];

export default function Challenge() {
  const [userChallenges, setUserChallenges] = useState(() => {
    const saved = localStorage.getItem('rc_challenges');
    return saved ? JSON.parse(saved) : [];
  });
  const [joined, setJoined] = useState(() => {
    const saved = localStorage.getItem('rc_joined');
    return saved ? JSON.parse(saved) : [1];
  });
  const [showModal, setShowModal] = useState(null);
  const [filterTheme, setFilterTheme] = useState('전체');
  const [filterLevel, setFilterLevel] = useState('전체');
  const [showDetail, setShowDetail] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [passwordModal, setPasswordModal] = useState(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const allChallenges = [...INITIAL_CHALLENGES, ...userChallenges];

  const toggleJoin = (id, password = '') => {
    const ch = allChallenges.find((c) => c.id === id);
    if (!ch) return;

    if (joined.includes(id)) {
      setJoined(joined.filter((x) => x !== id));
      localStorage.setItem('rc_joined', JSON.stringify(joined.filter((x) => x !== id)));
      return;
    }

    if (ch.password && password !== ch.password) {
      setPasswordError('비밀번호가 틀렸습니다');
      return;
    }

    if (ch.members >= ch.maxMembers) {
      setPasswordError('인원이 가득 찼습니다');
      return;
    }

    const newJoined = [...joined, id];
    setJoined(newJoined);
    localStorage.setItem('rc_joined', JSON.stringify(newJoined));
    setShowModal(id);
    setPasswordModal(null);
    setPasswordError('');
    setTimeout(() => setShowModal(null), 1500);
  };

  const handleJoinClick = (id) => {
    const ch = allChallenges.find((c) => c.id === id);
    if (ch?.password) {
      setPasswordModal(id);
      setPasswordInput('');
      setPasswordError('');
    } else {
      toggleJoin(id);
    }
  };

  const filtered = allChallenges.filter((c) => {
    if (filterTheme !== '전체') {
      const themeClean = c.theme || '';
      const filterClean = filterTheme.replace(/[\u{1f305}\u{1f4da}\u{1f319}\u{2600}\s]/gu, '').replace(/\ufe0f/g, '');
      if (!themeClean.includes(filterClean) && !c.title.includes(filterClean)) return false;
    }
    if (filterLevel !== '전체') {
      const lvClean = filterLevel.replace(/[\u{1f331}\u{26a1}\u{1f525}\s]/gu, '');
      if (c.level !== lvClean) return false;
    }
    return true;
  });

  const myChallenges = allChallenges.filter((c) => joined.includes(c.id));

  if (showCreate) {
    return <CreateChallenge onBack={() => setShowCreate(false)} onCreated={(ch) => setUserChallenges((prev) => [...prev, ch])} />;
  }

  if (showDetail) {
    const c = showDetail;
    return <ChallengeDetail challenge={c} onBack={() => setShowDetail(null)} />;
  }

  return (
    <div style={styles.container}>
      <div style={styles.headerRow}>
        <h3 style={styles.sectionTitle}>🔥 챌린지</h3>
        <button style={styles.createBtn} onClick={() => setShowCreate(true)}>+ 새 챌린지</button>
      </div>

      {myChallenges.length > 0 && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>📋 내 챌린지 ({myChallenges.length})</h3>
          {myChallenges.map((c) => (
            <div key={c.id} style={styles.myCard} onClick={() => setShowDetail(c)}>
              <div style={styles.myHeader}>
                <span style={{ ...styles.chip, background: c.color }}>{c.password ? '🔒' : '🌐'}</span>
                <strong>{c.title}</strong>
                <span style={styles.memberBadge}>{c.members}/{c.maxMembers}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>🔍 필터</h3>
        <div style={styles.filterRow}>
          {THEMES.map((t) => (
            <button key={t}
              style={{ ...styles.filterChip, background: filterTheme === t ? '#667eea' : '#f0f0f0', color: filterTheme === t ? '#fff' : '#666' }}
              onClick={() => setFilterTheme(t)}>{t}</button>
          ))}
        </div>
        <div style={styles.filterRow}>
          {LEVELS.map((l) => (
            <button key={l}
              style={{ ...styles.filterChip, background: filterLevel === l ? '#667eea' : '#f0f0f0', color: filterLevel === l ? '#fff' : '#666' }}
              onClick={() => setFilterLevel(l)}>{l}</button>
          ))}
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>🔥 챌린지 목록</h3>
        <div style={styles.challengeList}>
          {filtered.filter((c) => !joined.includes(c.id)).map((c) => (
            <div key={c.id} style={styles.card}>
              <div style={styles.cardLeft} onClick={() => setShowDetail(c)}>
                <div style={styles.cardTop}>
                  <span style={{ ...styles.chip, background: c.color }}>
                    {c.password ? '🔒 비공개' : '🌐 공개'}
                  </span>
                  <span style={styles.levelChip}>{c.level === '입문' ? '🌱' : c.level === '도전' ? '⚡' : '🔥'}</span>
                </div>
                <strong style={styles.cardTitle}>{c.title}</strong>
                <p style={styles.cardDesc}>{c.desc}</p>
                <div style={styles.cardMeta}>
                  <span>👥 {c.members}/{c.maxMembers}명</span>
                  <span>🎯 {c.goal}{c.unit}/일</span>
                </div>
              </div>
              <button style={{
                ...styles.joinBtn,
                background: c.members >= c.maxMembers ? '#aaa' : '#667eea',
              }}
                disabled={c.members >= c.maxMembers}
                onClick={() => handleJoinClick(c.id)}>
                {c.members >= c.maxMembers ? '마감' : '+ 참여하기'}
              </button>
            </div>
          ))}
          {filtered.filter((c) => !joined.includes(c.id)).length === 0 && (
            <p style={styles.emptyText}>모든 챌린지에 참여 중입니다!</p>
          )}
        </div>
      </div>

      {showModal && <div style={styles.modal}>✅ 챌린지에 참여했어요!</div>}

      {passwordModal && (
        <div style={styles.modalOverlay} onClick={() => setPasswordModal(null)}>
          <div style={styles.passwordModal} onClick={(e) => e.stopPropagation()}>
            <h3 style={styles.modalTitle}>🔒 비공개 챌린지</h3>
            <p style={styles.hint}>챌린지 비밀번호를 입력하세요</p>
            <input
              style={styles.passwordInput}
              type="password"
              placeholder="비밀번호"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && toggleJoin(passwordModal, passwordInput)}
            />
            {passwordError && <p style={styles.error}>{passwordError}</p>}
            <div style={styles.modalActions}>
              <button style={styles.modalBtn} onClick={() => toggleJoin(passwordModal, passwordInput)}>확인</button>
              <button style={{ ...styles.modalBtn, background: '#888' }} onClick={() => setPasswordModal(null)}>취소</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ChallengeDetail({ challenge: c, onBack }) {
  const navigate = useNavigate();
  const [attendanceRanking, setAttendanceRanking] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const demoMembers = [
        { uid: 'demo-user', displayName: '독서가' },
        { uid: 'demo-user2', displayName: '책읽는고양이' },
        { uid: 'demo-user3', displayName: '밤샘독서가' },
      ];
      const rows = [];
      for (const m of demoMembers) {
        const count = await getChallengeAttendanceCount(c.id, m.uid);
        const profile = await getUserProfile(m.uid);
        rows.push({
          uid: m.uid,
          displayName: profile?.displayName || m.displayName,
          photoURL: profile?.photoURL || '',
          count,
        });
      }
      rows.sort((a, b) => b.count - a.count);
      setAttendanceRanking(rows);
      setLoading(false);
    })();
  }, [c.id]);

  return (
    <div style={styles.container}>
      <button style={styles.backBtn} onClick={onBack}>← 뒤로</button>
      <div style={{ ...styles.detailCard, borderTop: `4px solid ${c.color}` }}>
        <div style={styles.detailTop}>
          <span style={{ ...styles.chip, background: c.color }}>
            {c.password ? '🔒 비공개방' : '🌐 공개방'}
          </span>
          <span>{c.level === '입문' ? '🌱' : c.level === '도전' ? '⚡' : '🔥'} {c.level}</span>
        </div>
        <h2 style={styles.detailTitle}>{c.title}</h2>
        <p style={styles.detailDesc}>{c.desc}</p>
        <div style={styles.detailMeta}>
          <span>👥 {c.members}/{c.maxMembers}명</span>
          <span>🎯 하루 {c.goal}{c.unit}</span>
          {c.password && <span>🔒 비밀번호 필요</span>}
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>🏆 출석 랭킹 (누적)</h3>
        {loading ? (
          <p style={styles.emptyText}>로딩 중...</p>
        ) : attendanceRanking.length === 0 ? (
          <p style={styles.emptyText}>아직 출석 기록이 없습니다</p>
        ) : (
          <div style={styles.rankingList}>
            {attendanceRanking.map((row, i) => (
              <div key={row.uid} style={styles.rankingRow} onClick={() => navigate(`/user/${row.uid}`)}>
                <span style={styles.rankNum}>{i + 1}</span>
                <img
                  src={row.photoURL || `https://api.dicebear.com/7.x/thumbs/svg?seed=${row.displayName}`}
                  alt="" style={styles.rankAvatar}
                />
                <div style={styles.rankInfo}>
                  <strong style={styles.rankName}>{row.displayName}</strong>
                  <span style={styles.rankCount}>{row.count}회 출석</span>
                </div>
                <span style={{
                  ...styles.rankBadge,
                  background: i === 0 ? '#ffd700' : i === 1 ? '#c0c0c0' : i === 2 ? '#cd7f32' : '#eee',
                  color: i < 3 ? '#333' : '#888',
                }}>
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}위`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>📌 참여 방법</h3>
        <p style={styles.hintText}>
          RecordTimer에서 독서 시간을 기록하면 자동으로 챌린지 출석이 인정됩니다.
          매일 목표 시간을 달성하면 출석 횟수가 누적됩니다.
        </p>
      </div>
    </div>
  );
}

function CreateChallenge({ onBack, onCreated }) {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [theme, setTheme] = useState('습관');
  const [level, setLevel] = useState('입문');
  const [goalValue, setGoalValue] = useState('15');
  const [unit, setUnit] = useState('분');
  const [maxMembers, setMaxMembers] = useState('20');
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState('');

  const handleCreate = () => {
    if (!title.trim()) return;
    const newCh = {
      id: nextId++,
      title: title.trim(),
      desc: desc.trim() || `${title.trim()} 챌린지`,
      members: 1,
      maxMembers: parseInt(maxMembers) || 20,
      unit,
      goal: parseInt(goalValue) || 15,
      color: ['#667eea', '#f093fb', '#4facfe', '#43e97b', '#fa8231', '#fc5c65'][Math.floor(Math.random() * 6)],
      theme,
      level,
      password: isPrivate ? password : '',
      creator: 'user',
    };
    const saved = localStorage.getItem('rc_challenges');
    const list = saved ? JSON.parse(saved) : [];
    list.push(newCh);
    localStorage.setItem('rc_challenges', JSON.stringify(list));
    localStorage.setItem('rc_joined', JSON.stringify([...(JSON.parse(localStorage.getItem('rc_joined') || '[1]')), newCh.id]));
    if (onCreated) onCreated(newCh);
    onBack();
  };

  return (
    <div style={styles.container}>
      <button style={styles.backBtn} onClick={onBack}>← 뒤로</button>
      <div style={styles.createCard}>
        <h2 style={styles.createTitle}>새 챌린지 만들기</h2>

        <label style={styles.label}>챌린지 이름</label>
        <input style={styles.input} placeholder="예: 도파민 디톡스단" value={title} onChange={(e) => setTitle(e.target.value)} />

        <label style={styles.label}>설명</label>
        <textarea style={styles.textarea} placeholder="챌린지 설명을 입력하세요" value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} />

        <label style={styles.label}>테마</label>
        <div style={styles.chipRow}>
          {['습관', '완독', '밤샘', '자기계발'].map((t) => (
            <button key={t} style={{ ...styles.chipSelect, background: theme === t ? '#667eea' : '#f0f0f0', color: theme === t ? '#fff' : '#666' }}
              onClick={() => setTheme(t)}>{t}</button>
          ))}
        </div>

        <label style={styles.label}>난이도</label>
        <div style={styles.chipRow}>
          {['입문', '도전', '고수'].map((l) => (
            <button key={l} style={{ ...styles.chipSelect, background: level === l ? '#667eea' : '#f0f0f0', color: level === l ? '#fff' : '#666' }}
              onClick={() => setLevel(l)}>{l === '입문' ? '🌱 입문' : l === '도전' ? '⚡ 도전' : '🔥 고수'}</button>
          ))}
        </div>

        <label style={styles.label}>목표</label>
        <div style={styles.goalRow}>
          <input style={{ ...styles.input, flex: 1 }} type="number" value={goalValue} onChange={(e) => setGoalValue(e.target.value)} />
          <select style={styles.select} value={unit} onChange={(e) => setUnit(e.target.value)}>
            <option value="분">분</option>
            <option value="페이지">페이지</option>
            <option value="권">권</option>
            <option value="일">일</option>
          </select>
        </div>

        <label style={styles.label}>최대 인원</label>
        <input style={styles.input} type="number" value={maxMembers} onChange={(e) => setMaxMembers(e.target.value)} min="2" max="500" />

        <label style={styles.label}>
          <input type="checkbox" checked={isPrivate} onChange={() => setIsPrivate(!isPrivate)} style={{ marginRight: '8px' }} />
          비공개 방 (비밀번호 필요)
        </label>
        {isPrivate && (
          <input style={styles.input} type="password" placeholder="비밀번호 설정" value={password} onChange={(e) => setPassword(e.target.value)} />
        )}

        <button style={styles.createBtnFull} onClick={handleCreate}>챌린지 만들기 🚀</button>
      </div>
    </div>
  );
}

const styles = {
  container: { padding: '16px', paddingBottom: '80px', minHeight: '100vh', background: '#f8f9fa' },
  headerRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' },
  backBtn: { padding: '8px 16px', background: 'none', border: 'none', fontSize: '15px', fontWeight: 600, color: '#667eea', cursor: 'pointer', marginBottom: '12px' },
  section: { marginBottom: '20px' },
  sectionTitle: { fontSize: '15px', fontWeight: 700, color: '#333', marginBottom: '10px' },
  createBtn: { padding: '8px 16px', background: '#667eea', color: '#fff', border: 'none', borderRadius: '10px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' },
  filterRow: { display: 'flex', gap: '6px', marginBottom: '8px', flexWrap: 'wrap' },
  filterChip: { padding: '6px 14px', borderRadius: '20px', border: 'none', fontSize: '12px', fontWeight: 600, cursor: 'pointer' },
  myCard: { background: '#fff', borderRadius: '12px', padding: '14px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', marginBottom: '10px', cursor: 'pointer' },
  myHeader: { display: 'flex', alignItems: 'center', gap: '8px' },
  chip: { padding: '2px 10px', borderRadius: '10px', color: '#fff', fontSize: '11px', fontWeight: 600 },
  memberBadge: { marginLeft: 'auto', fontSize: '11px', color: '#888' },
  challengeList: { display: 'flex', flexDirection: 'column', gap: '10px' },
  card: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fff', borderRadius: '14px', padding: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  cardLeft: { flex: 1, cursor: 'pointer' },
  cardTop: { display: 'flex', gap: '6px', marginBottom: '6px' },
  levelChip: { fontSize: '14px' },
  cardTitle: { display: 'block', fontSize: '15px', marginBottom: '4px', color: '#333' },
  cardDesc: { fontSize: '13px', color: '#888', margin: '0 0 4px' },
  cardMeta: { display: 'flex', gap: '12px', fontSize: '12px', color: '#aaa' },
  joinBtn: { padding: '10px 18px', color: '#fff', border: 'none', borderRadius: '10px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' },
  emptyText: { textAlign: 'center', color: '#aaa', padding: '20px', fontSize: '13px' },
  modal: { position: 'fixed', bottom: '100px', left: '50%', transform: 'translateX(-50%)', background: '#333', color: '#fff', padding: '12px 24px', borderRadius: '12px', fontSize: '15px', fontWeight: 600, zIndex: 200, boxShadow: '0 4px 20px rgba(0,0,0,0.2)' },
  modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.4)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  passwordModal: { background: '#fff', borderRadius: '16px', padding: '24px', width: '300px', textAlign: 'center' },
  modalTitle: { fontSize: '16px', fontWeight: 700, marginBottom: '8px', color: '#333' },
  hint: { fontSize: '13px', color: '#888', marginBottom: '12px' },
  passwordInput: { width: '100%', padding: '12px', fontSize: '18px', letterSpacing: '4px', textAlign: 'center', border: '2px solid #e0e0e0', borderRadius: '10px', marginBottom: '8px' },
  error: { fontSize: '12px', color: '#e74c3c', marginBottom: '8px' },
  modalActions: { display: 'flex', gap: '8px', marginTop: '8px' },
  modalBtn: { flex: 1, padding: '10px', fontSize: '14px', fontWeight: 600, color: '#fff', background: '#667eea', border: 'none', borderRadius: '10px', cursor: 'pointer' },
  detailCard: { background: '#fff', borderRadius: '14px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', marginBottom: '16px' },
  detailTop: { display: 'flex', gap: '8px', marginBottom: '12px' },
  detailTitle: { fontSize: '20px', fontWeight: 700, marginBottom: '8px', color: '#333' },
  detailDesc: { fontSize: '14px', color: '#888', marginBottom: '16px' },
  detailMeta: { display: 'flex', gap: '16px', fontSize: '13px', color: '#666', marginBottom: '16px', flexWrap: 'wrap' },
  rankingList: { display: 'flex', flexDirection: 'column', gap: '8px' },
  rankingRow: { display: 'flex', alignItems: 'center', gap: '10px', padding: '10px', borderRadius: '10px', background: '#f8f9fa', cursor: 'pointer' },
  rankNum: { width: '24px', fontSize: '14px', fontWeight: 700, color: '#888', textAlign: 'center' },
  rankAvatar: { width: '36px', height: '36px', borderRadius: '50%' },
  rankInfo: { flex: 1 },
  rankName: { fontSize: '14px', color: '#333', display: 'block' },
  rankCount: { fontSize: '12px', color: '#888' },
  rankBadge: { padding: '4px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: 600 },
  hintText: { fontSize: '13px', color: '#888', lineHeight: '1.6' },
  createCard: { background: '#fff', borderRadius: '14px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  createTitle: { fontSize: '18px', fontWeight: 700, marginBottom: '20px', color: '#333' },
  label: { display: 'block', fontSize: '13px', fontWeight: 600, color: '#555', marginBottom: '6px', marginTop: '14px' },
  input: { width: '100%', padding: '12px 14px', fontSize: '14px', border: '2px solid #e0e0e0', borderRadius: '10px', outline: 'none', boxSizing: 'border-box' },
  textarea: { width: '100%', padding: '12px 14px', fontSize: '14px', border: '2px solid #e0e0e0', borderRadius: '10px', outline: 'none', resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box' },
  chipRow: { display: 'flex', gap: '8px' },
  chipSelect: { padding: '8px 16px', borderRadius: '10px', border: 'none', fontSize: '13px', fontWeight: 600, cursor: 'pointer' },
  goalRow: { display: 'flex', gap: '8px' },
  select: { padding: '12px', fontSize: '14px', border: '2px solid #e0e0e0', borderRadius: '10px', background: '#fff' },
  createBtnFull: { width: '100%', padding: '14px', marginTop: '20px', background: '#667eea', color: '#fff', border: 'none', borderRadius: '12px', fontSize: '15px', fontWeight: 700, cursor: 'pointer' },
};
