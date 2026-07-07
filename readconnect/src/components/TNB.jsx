import { logOut } from '../firebase/auth';
import { useNavigate } from 'react-router-dom';

export default function TNB() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logOut();
    navigate('/');
  };

  return (
    <header style={styles.header}>
      <span style={styles.logo} onClick={() => navigate('/home')}>
        📖 ReadConnect
      </span>
      <div style={styles.actions}>
        <button style={styles.iconBtn} onClick={() => {}} title="검색">
          🔍
        </button>
        <button style={styles.iconBtn} onClick={() => {}} title="알림">
          🔔
        </button>
        <button style={styles.logoutBtn} onClick={handleLogout}>
          로그아웃
        </button>
      </div>
    </header>
  );
}

const styles = {
  header: {
    position: 'sticky',
    top: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    background: '#fff',
    borderBottom: '1px solid #eee',
    zIndex: 99,
  },
  logo: {
    fontSize: '18px',
    fontWeight: 700,
    color: '#333',
    cursor: 'pointer',
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  iconBtn: {
    padding: '4px 8px',
    fontSize: '18px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    lineHeight: 1,
  },
  logoutBtn: {
    padding: '6px 14px',
    fontSize: '13px',
    color: '#888',
    background: '#f5f5f5',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
  },
};
