import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { hasFirebaseConfig } from '../firebase/config';

export default function Login() {
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (user) navigate('/home');
  }, [user, navigate]);

  const handleGoogleLogin = async () => {
    const { signInWithGoogle } = await import('../firebase/auth');
    try {
      await signInWithGoogle();
    } catch (err) {
      alert(err.message || '로그인에 실패했습니다.');
    }
  };

  const handleDemoLogin = async () => {
    const { signInDemo } = await import('../firebase/auth');
    signInDemo();
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.logo}>📖</div>
        <h1 style={styles.title}>ReadConnect</h1>
        <p style={styles.subtitle}>"하루 10분, 함께 만드는 독서 습관"</p>
        <p style={styles.description}>
          숏폼 중독에서 벗어나<br />함께 읽는 즐거움을 경험하세요
        </p>

        <div style={styles.btnGroup}>
          <button style={styles.googleBtn} onClick={handleGoogleLogin}>
            <span style={styles.googleIcon}>G</span>
            Google로 시작하기
          </button>
          {!hasFirebaseConfig && (
            <>
              <button style={styles.demoBtn} onClick={handleDemoLogin}>
                🛠️ 데모 모드로 시작하기
              </button>
              <p style={styles.firebaseHint}>
                📌 <strong>Google 로그인</strong>은 Firebase 연동 후 사용 가능합니다.<br />
                Firebase Console에서 프로젝트 생성 후<br />
                프로젝트 루트의 <code>.env</code> 파일에 설정을 추가하세요.
              </p>
            </>
          )}
        </div>

        <p style={styles.terms}>
          로그인 시 서비스 이용약관 및 개인정보처리방침에 동의합니다.
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    padding: '20px',
  },
  card: {
    textAlign: 'center',
    padding: '50px 36px',
    borderRadius: '24px',
    background: 'white',
    boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
    maxWidth: '400px',
    width: '100%',
  },
  logo: { fontSize: '64px', marginBottom: '12px' },
  title: { fontSize: '28px', fontWeight: 700, color: '#333', margin: '0 0 6px' },
  subtitle: { fontSize: '15px', color: '#888', marginBottom: '8px' },
  description: {
    fontSize: '14px',
    color: '#aaa',
    lineHeight: '1.6',
    marginBottom: '32px',
  },
  btnGroup: { display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' },
  googleBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    padding: '14px',
    fontSize: '15px',
    fontWeight: 600,
    color: '#333',
    background: '#fff',
    border: '2px solid #ddd',
    borderRadius: '12px',
    cursor: 'pointer',
  },
  demoBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    padding: '14px',
    fontSize: '15px',
    fontWeight: 600,
    color: '#856404',
    background: '#fff3cd',
    border: '2px solid #ffc107',
    borderRadius: '12px',
    cursor: 'pointer',
  },
  googleIcon: {
    display: 'inline-flex',
    justifyContent: 'center',
    alignItems: 'center',
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    background: '#4285F4',
    color: '#fff',
    fontWeight: 700,
    fontSize: '12px',
  },
  terms: { fontSize: '11px', color: '#bbb', lineHeight: '1.6' },
  firebaseHint: {
    fontSize: '11px', color: '#888', lineHeight: '1.6',
    padding: '10px', background: '#f8f9fa', borderRadius: '8px', margin: 0,
  },
};
