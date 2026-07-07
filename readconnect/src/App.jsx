import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import HomeFeed from './pages/HomeFeed';
import Challenge from './pages/Challenge';
import RecordTimer from './pages/RecordTimer';
import MyLibrary from './pages/MyLibrary';
import MyProfile from './pages/MyProfile';
import UserProfile from './pages/UserProfile';
import TNB from './components/TNB';
import GNB from './components/GNB';

function ProtectedLayout({ children, hideGNB }) {
  return (
    <div style={layoutStyle}>
      <TNB />
      {children}
      {!hideGNB && <GNB />}
    </div>
  );
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={loadingStyle}>
        <div style={spinnerStyle} />
        <p>로딩 중...</p>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={!user ? <Login /> : <Navigate to="/home" />} />
      <Route
        path="/home"
        element={user ? <ProtectedLayout><HomeFeed /></ProtectedLayout> : <Navigate to="/" />}
      />
      <Route
        path="/challenge"
        element={user ? <ProtectedLayout><Challenge /></ProtectedLayout> : <Navigate to="/" />}
      />
      <Route
        path="/record"
        element={user ? <ProtectedLayout><RecordTimer /></ProtectedLayout> : <Navigate to="/" />}
      />
      <Route
        path="/library"
        element={user ? <ProtectedLayout><MyLibrary /></ProtectedLayout> : <Navigate to="/" />}
      />
      <Route
        path="/profile"
        element={user ? <ProtectedLayout><MyProfile /></ProtectedLayout> : <Navigate to="/" />}
      />
      <Route
        path="/user/:uid"
        element={user ? <ProtectedLayout><UserProfile /></ProtectedLayout> : <Navigate to="/" />}
      />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

const layoutStyle = {
  maxWidth: '480px',
  margin: '0 auto',
  minHeight: '100vh',
  background: '#f8f9fa',
};

const loadingStyle = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  height: '100vh',
  gap: '12px',
  color: '#888',
};

const spinnerStyle = {
  width: '36px',
  height: '36px',
  border: '3px solid #eee',
  borderTop: '3px solid #667eea',
  borderRadius: '50%',
  animation: 'spin 0.8s linear infinite',
};
