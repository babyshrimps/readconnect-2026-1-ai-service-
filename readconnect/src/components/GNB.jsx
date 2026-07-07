import { useLocation, useNavigate } from 'react-router-dom';

const tabs = [
  { path: '/home', label: '홈', icon: '🏠' },
  { path: '/challenge', label: '챌린지', icon: '🏆' },
  { path: '/record', label: '', icon: '➕', center: true },
  { path: '/library', label: '내 서재', icon: '📚' },
  { path: '/profile', label: '마이', icon: '👤' },
];

export default function GNB() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav style={navStyle}>
      {tabs.map((tab) => {
        const active = location.pathname === tab.path;
        return (
          <button
            key={tab.path}
            style={{
              ...tabStyle,
              color: active ? '#667eea' : '#999',
              padding: tab.center ? '0 0 8px' : '8px 0',
            }}
            onClick={() => navigate(tab.path)}
          >
            <span
              style={
                tab.center
                  ? centerIconActiveStyle
                  : { ...iconStyle, color: active ? '#667eea' : '#999' }
              }
            >
              {tab.icon}
            </span>
            {!tab.center && <span style={labelStyle}>{tab.label}</span>}
          </button>
        );
      })}
    </nav>
  );
}

const navStyle = {
  position: 'fixed',
  bottom: 0,
  left: 0,
  right: 0,
  display: 'flex',
  background: '#fff',
  borderTop: '1px solid #eee',
  zIndex: 100,
};

const tabStyle = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '2px',
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  fontSize: '11px',
  fontWeight: 600,
  transition: 'all 0.2s',
};

const iconStyle = {
  fontSize: '22px',
  lineHeight: 1,
};

const centerIconActiveStyle = {
  width: '52px',
  height: '52px',
  background: 'linear-gradient(135deg, #667eea, #764ba2)',
  color: '#fff',
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '26px',
  boxShadow: '0 4px 14px rgba(102,126,234,0.4)',
  position: 'relative',
  top: '-12px',
};

const labelStyle = {
  fontSize: '10px',
  lineHeight: 1,
};
