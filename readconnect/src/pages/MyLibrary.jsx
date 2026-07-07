import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getUserProfile, getUserBooks, getStreaks } from '../firebase/firestore';
import StreakHeatmap from '../components/StreakHeatmap';
import { Pie } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

const TABS = [
  { key: 'reading', label: '읽는 중' },
  { key: 'done', label: '다 읽음' },
  { key: 'wish', label: '읽고 싶음' },
];

export default function MyLibrary() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [books, setBooks] = useState([]);
  const [streaks, setStreaks] = useState([]);
  const [activeTab, setActiveTab] = useState('reading');
  const [selectedDate, setSelectedDate] = useState(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [p, b, s] = await Promise.all([
        getUserProfile(user.uid),
        getUserBooks(user.uid),
        getStreaks(user.uid),
      ]);
      setProfile(p);
      setBooks(b);
      setStreaks(s);
    })();
  }, [user]);

  const genreCount = {};
  const genreColors = {
    자기계발: '#667eea', 소설: '#f093fb', 인문학: '#4facfe',
    과학: '#43e97b', 역사: '#fa8231', 경제: '#f7b731',
    예술: '#fc5c65', 기타: '#a5b1c2',
  };
  books.forEach((b) => {
    const g = b.authors?.[0] || '기타';
    genreCount[g] = (genreCount[g] || 0) + 1;
  });

  const sortedGenres = Object.entries(genreCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const hasGenreData = sortedGenres.length > 0;

  const pieData = hasGenreData ? {
    labels: sortedGenres.map(([g]) => g),
    datasets: [{
      data: sortedGenres.map(([, v]) => v),
      backgroundColor: sortedGenres.map(([g]) => genreColors[g] || genreColors.기타),
      borderWidth: 0,
    }],
  } : null;

  const pieOptions = {
    plugins: {
      legend: { position: 'bottom', labels: { padding: 12, usePointStyle: true, font: { size: 11 } } },
      tooltip: { enabled: true },
    },
    maintainAspectRatio: false,
  };

  const filteredBooks = books.filter((b) => b.status === activeTab);

  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const dateSet = new Set(streaks);
  const calDays = [];
  for (let i = 0; i < firstDay; i++) calDays.push(null);
  for (let i = 1; i <= daysInMonth; i++) {
    const d = new Date(year, month, i);
    const key = d.toISOString().split('T')[0];
    calDays.push({ day: i, active: dateSet.has(key), date: key });
  }

  return (
    <div style={styles.container}>
      <div style={styles.profileCard}>
        <img
          src={user?.photoURL || `https://api.dicebear.com/7.x/thumbs/svg?seed=${user?.displayName || 'user'}`}
          alt="" style={styles.avatar}
        />
        <div style={styles.profileInfo}>
          <h2 style={styles.nickname}>{user?.displayName || '독서가'}</h2>
          <p style={styles.totalTime}>총 누적 독서 시간: {profile?.totalMinutes || 0}분</p>
        </div>
      </div>

      <StreakHeatmap dates={streaks} months={6} />

      <div style={styles.calendarCard}>
        <h3 style={styles.sectionTitle}>
          📅 {year}년 {month + 1}월
        </h3>
        <div style={styles.weekdays}>
          {['일', '월', '화', '수', '목', '금', '토'].map((w, i) => (
            <span key={w} style={{ ...styles.weekday, color: i === 0 ? '#e74c3c' : i === 6 ? '#3498db' : '#888' }}>
              {w}
            </span>
          ))}
        </div>
        <div style={styles.calendarGrid}>
          {calDays.map((d, i) => (
            <div key={i} style={styles.calCell}>
              {d && (
                <div
                  style={{
                    ...styles.calDay,
                    background: d.active ? '#667eea' : '#f5f5f5',
                    color: d.active ? '#fff' : '#ccc',
                    cursor: 'pointer',
                  }}
                  onClick={() => setSelectedDate(d.active ? d.date : null)}
                >
                  {d.day}
                </div>
              )}
            </div>
          ))}
        </div>
        {selectedDate && (
          <p style={styles.selectedDate}>✅ {selectedDate} 독서 완료</p>
        )}
      </div>

      <div style={styles.reportCard}>
        <h3 style={styles.sectionTitle}>📊 독서 리포트</h3>
        <div style={styles.reportRow}>
          <div style={styles.reportItem}>
            <span style={styles.reportNum}>{books.length}</span>
            <span style={styles.reportLabel}>읽은 책</span>
          </div>
          <div style={styles.reportItem}>
            <span style={styles.reportNum}>{profile?.totalMinutes || 0}</span>
            <span style={styles.reportLabel}>누적 분</span>
          </div>
          <div style={styles.reportItem}>
            <span style={styles.reportNum}>{streaks.length}</span>
            <span style={styles.reportLabel}>독서 일수</span>
          </div>
          <div style={styles.reportItem}>
            <span style={styles.reportNum}>
              {profile?.totalMinutes ? Math.round(profile.totalMinutes / books.length || 1) : 0}
            </span>
            <span style={styles.reportLabel}>평균 분</span>
          </div>
        </div>

        <h4 style={styles.chartTitle}>선호 장르</h4>
        {hasGenreData && pieData ? (
          <div style={styles.chartWrap}>
            <Pie data={pieData} options={pieOptions} />
          </div>
        ) : (
          <p style={styles.noData}>아직 데이터가 충분하지 않습니다.</p>
        )}
        <button style={styles.shareBtn}>📤 리포트 공유하기</button>
      </div>

      <div style={styles.librarySection}>
        <div style={styles.tabBar}>
          {TABS.map((tab) => (
            <button key={tab.key}
              style={{
                ...styles.tab,
                color: activeTab === tab.key ? '#667eea' : '#999',
                borderBottom: activeTab === tab.key ? '3px solid #667eea' : '3px solid transparent',
              }}
              onClick={() => setActiveTab(tab.key)}
            >{tab.label}</button>
          ))}
        </div>
        {filteredBooks.length === 0 ? (
          <p style={styles.emptyText}>이 카테고리에 책이 없습니다.</p>
        ) : (
          <div style={styles.bookGrid}>
            {filteredBooks.map((book) => (
              <div key={book.id} style={styles.bookCard}>
                <img src={book.thumbnail || '/no-cover.png'} alt={book.title} style={styles.bookCover} />
                <p style={styles.bookTitle}>{book.title}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: { padding: '16px', paddingBottom: '80px', minHeight: '100vh', background: '#f8f9fa' },
  profileCard: {
    display: 'flex', alignItems: 'center', gap: '16px', padding: '20px',
    background: '#fff', borderRadius: '14px', marginBottom: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  avatar: { width: '60px', height: '60px', borderRadius: '50%', objectFit: 'cover' },
  profileInfo: {},
  nickname: { fontSize: '18px', fontWeight: 700, margin: '0 0 2px', color: '#333' },
  totalTime: { fontSize: '13px', color: '#888', margin: 0 },
  sectionTitle: { fontSize: '15px', fontWeight: 600, marginBottom: '12px', color: '#444' },
  calendarCard: {
    background: '#fff', borderRadius: '14px', padding: '16px', marginBottom: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  weekdays: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', marginBottom: '6px' },
  weekday: { textAlign: 'center', fontSize: '11px', fontWeight: 600 },
  calendarGrid: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' },
  calCell: { aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  calDay: {
    width: '30px', height: '30px', borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '12px', fontWeight: 600,
  },
  selectedDate: { textAlign: 'center', fontSize: '12px', color: '#667eea', marginTop: '8px', fontWeight: 600 },
  reportCard: {
    background: '#fff', borderRadius: '14px', padding: '16px', marginBottom: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  reportRow: { display: 'flex', justifyContent: 'space-around', marginBottom: '16px' },
  reportItem: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' },
  reportNum: { fontSize: '20px', fontWeight: 700, color: '#667eea' },
  reportLabel: { fontSize: '11px', color: '#888' },
  chartTitle: { fontSize: '13px', fontWeight: 600, color: '#555', marginBottom: '10px' },
  chartWrap: { height: '200px', display: 'flex', justifyContent: 'center' },
  noData: { textAlign: 'center', color: '#aaa', fontSize: '13px', padding: '30px' },
  shareBtn: {
    width: '100%', padding: '12px', marginTop: '14px',
    background: '#f0eeff', color: '#667eea', border: 'none',
    borderRadius: '10px', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
  },
  librarySection: {
    background: '#fff', borderRadius: '14px', padding: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  tabBar: { display: 'flex', marginBottom: '14px' },
  tab: { flex: 1, padding: '8px 0', background: 'none', border: 'none', fontSize: '13px', fontWeight: 600, cursor: 'pointer' },
  emptyText: { textAlign: 'center', color: '#aaa', padding: '30px 0', fontSize: '13px' },
  bookGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' },
  bookCard: { textAlign: 'center' },
  bookCover: {
    width: '100%', aspectRatio: '3/4', borderRadius: '8px', objectFit: 'cover',
    marginBottom: '4px', boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
  },
  bookTitle: { fontSize: '11px', color: '#555', margin: 0, lineHeight: '1.3' },
};
