import { useState, useRef, useCallback, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { addBookToLibrary, addFeed, markStreak, addRecord, updateReadingTemp, updateTotalMinutes, markChallengeAttendance } from '../firebase/firestore';
import { useNavigate } from 'react-router-dom';

const GOOGLE_BOOKS_API = 'https://www.googleapis.com/books/v1/volumes';
const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_BOOKS_API_KEY || '';

export default function RecordTimer() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [books, setBooks] = useState([]);
  const [selectedBook, setSelectedBook] = useState(null);
  const [timer, setTimer] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [pages, setPages] = useState('');
  const [searching, setSearching] = useState(false);
  const [step, setStep] = useState(1);

  const intervalRef = useRef(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const searchBooks = useCallback(async () => {
    if (!query.trim()) return;
    setSearching(true);
    setBooks([]);
    try {
      const keyParam = GOOGLE_API_KEY ? `&key=${GOOGLE_API_KEY}` : '';
      const res = await fetch(
        `${GOOGLE_BOOKS_API}?q=${encodeURIComponent(query)}&maxResults=20${keyParam}`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data = await res.json();
      if (!data.items || data.items.length === 0) {
        setBooks([]);
        return;
      }
      const items = data.items.map((item) => ({
        id: item.id,
        title: item.volumeInfo?.title || 'Unknown',
        authors: item.volumeInfo?.authors || ['Unknown'],
        thumbnail: item.volumeInfo?.imageLinks?.thumbnail?.replace('http:', 'https:') || '',
        categories: item.volumeInfo?.categories || [],
        isbn: item.volumeInfo?.industryIdentifiers?.[0]?.identifier || '',
      }));
      setBooks(items);
    } catch (err) {
      console.error('Search failed', err);
      setBooks([]);
    } finally {
      setSearching(false);
    }
  }, [query]);

  const selectBook = (book) => {
    setSelectedBook(book);
    setStep(2);
  };

  const startTimer = () => {
    setIsRunning(true);
    intervalRef.current = setInterval(() => setTimer((p) => p + 1), 1000);
  };

  const pauseTimer = () => {
    setIsRunning(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const stopTimer = () => {
    pauseTimer();
    setStep(3);
  };

  const submitReading = async () => {
    if (!user || !selectedBook) return;
    try {
      const minutes = Math.max(1, Math.round(timer / 60));
      const readTime = timer;
      await addFeed({
        uid: user.uid,
        authorName: user.displayName || '독서가',
        authorPhoto: user.photoURL || '',
        type: 'RECORD',
        bookTitle: selectedBook.title,
        bookCover: selectedBook.thumbnail,
        content: `${selectedBook.title} - ${minutes}분 읽음`,
      });
      await addBookToLibrary(user.uid, selectedBook);
      await updateTotalMinutes(user.uid, minutes);
      await markStreak(user.uid);
      await updateReadingTemp(user.uid, 3);
      await addRecord(user.uid, {
        bookTitle: selectedBook.title,
        bookCover: selectedBook.thumbnail,
        isbn: selectedBook.isbn || '',
        readTimeSeconds: readTime,
        readPages: parseInt(pages) || 0,
      });
      const joinedStr = localStorage.getItem('rc_joined');
      if (joinedStr) {
        const joinedChallenges = JSON.parse(joinedStr);
        for (const cId of joinedChallenges) {
          await markChallengeAttendance(user.uid, cId).catch(() => {});
        }
      }
      navigate('/home');
    } catch (err) {
      console.error('Submit failed', err);
    }
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') searchBooks();
  };

  if (step === 2 && selectedBook) {
    return (
      <div style={styles.container}>
        <div style={styles.timerContainer}>
          <h2 style={styles.timerTitle}>⏱️ 독서 타이머</h2>
          <img
            src={selectedBook.thumbnail || '/no-cover.png'}
            alt={selectedBook.title}
            style={styles.timerBookCover}
          />
          <p style={styles.timerBookTitle}>{selectedBook.title}</p>
          <div style={styles.timerDisplay}>{formatTimer(timer)}</div>
          <div style={styles.timerActions}>
            {!isRunning ? (
              <button style={styles.timerBtn} onClick={startTimer}>▶ 시작</button>
            ) : (
              <button style={styles.timerBtn} onClick={pauseTimer}>⏸ 일시정지</button>
            )}
            <button style={styles.stopBtn} onClick={stopTimer}>⏹ 종료</button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 3) {
    return (
      <div style={styles.container}>
        <div style={styles.completeContainer}>
          <h2 style={styles.timerTitle}>📖 독서 완료!</h2>
          <p style={styles.completeTime}>총 읽은 시간: {formatTimer(timer)}</p>
          <input
            style={styles.pageInput}
            placeholder="몇 페이지까지 읽으셨나요?"
            value={pages}
            onChange={(e) => setPages(e.target.value)}
            type="number"
          />
          <button style={styles.submitBtn} onClick={submitReading}>
            피드에 공유하기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.stepTitle}>어떤 책을 읽으실 건가요?</h2>
      <div style={styles.searchBox}>
        <input
          style={styles.input}
          placeholder="책 제목을 입력하세요"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button style={styles.searchBtn} onClick={searchBooks}>검색</button>
      </div>
      {searching && <p style={styles.status}>검색 중...</p>}
      <div style={styles.bookList}>
        {books.map((book) => (
          <div key={book.id} style={styles.bookItem} onClick={() => selectBook(book)}>
            <img src={book.thumbnail || '/no-cover.png'} alt={book.title} style={styles.bookCover} />
            <div style={styles.bookMeta}>
              <strong>{book.title}</strong>
              <span style={styles.author}>{book.authors.join(', ')}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  container: { padding: '16px', paddingBottom: '80px', minHeight: '100vh', background: '#f8f9fa' },
  stepTitle: { fontSize: '18px', fontWeight: 700, marginBottom: '14px', color: '#333' },
  searchBox: { display: 'flex', gap: '8px', marginBottom: '16px' },
  input: {
    flex: 1, padding: '14px 16px', fontSize: '15px', border: '2px solid #e0e0e0',
    borderRadius: '12px', outline: 'none',
  },
  searchBtn: {
    padding: '14px 24px', background: '#667eea', color: '#fff', border: 'none',
    borderRadius: '12px', fontSize: '15px', fontWeight: 600, cursor: 'pointer',
  },
  status: { textAlign: 'center', color: '#888', marginBottom: '12px' },
  bookList: { display: 'flex', flexDirection: 'column', gap: '10px' },
  bookItem: {
    display: 'flex', gap: '14px', padding: '12px', background: '#fff',
    borderRadius: '12px', cursor: 'pointer', boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
  },
  bookCover: { width: '50px', height: '72px', borderRadius: '6px', objectFit: 'cover' },
  bookMeta: { display: 'flex', flexDirection: 'column', gap: '4px', justifyContent: 'center' },
  author: { fontSize: '13px', color: '#888' },
  timerContainer: { display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '30px' },
  timerTitle: { fontSize: '20px', fontWeight: 700, color: '#333', marginBottom: '20px' },
  timerBookCover: {
    width: '110px', height: '158px', borderRadius: '10px', objectFit: 'cover',
    marginBottom: '12px', boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
  },
  timerBookTitle: { fontSize: '15px', fontWeight: 600, color: '#444', marginBottom: '28px' },
  timerDisplay: {
    fontSize: '52px', fontWeight: 700, fontFamily: 'monospace',
    color: '#333', marginBottom: '32px', letterSpacing: '4px',
  },
  timerActions: { display: 'flex', gap: '12px' },
  timerBtn: {
    padding: '14px 32px', fontSize: '15px', fontWeight: 600,
    background: '#667eea', color: '#fff', border: 'none', borderRadius: '14px', cursor: 'pointer',
  },
  stopBtn: {
    padding: '14px 32px', fontSize: '15px', fontWeight: 600,
    background: '#e74c3c', color: '#fff', border: 'none', borderRadius: '14px', cursor: 'pointer',
  },
  completeContainer: { display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '60px', gap: '16px' },
  completeTime: { fontSize: '18px', color: '#666' },
  pageInput: {
    width: '80%', maxWidth: '300px', padding: '14px 16px', fontSize: '16px',
    border: '2px solid #e0e0e0', borderRadius: '12px', textAlign: 'center', outline: 'none',
  },
  submitBtn: {
    padding: '16px 40px', fontSize: '16px', fontWeight: 700,
    background: '#667eea', color: '#fff', border: 'none', borderRadius: '14px', cursor: 'pointer',
  },
};
