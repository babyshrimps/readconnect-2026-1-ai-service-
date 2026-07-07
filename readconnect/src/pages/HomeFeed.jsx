import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { subscribeFeeds, likeFeed, getFollowingUids, followUser, unfollowUser } from '../firebase/firestore';
import { useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';

const PAGE_SIZE = 10;

export default function HomeFeed() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [feeds, setFeeds] = useState([]);
  const [displayCount, setDisplayCount] = useState(PAGE_SIZE);
  const [totalReaders, setTotalReaders] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [goalPages] = useState(30);
  const [readPages] = useState(12);
  const goalPercent = Math.min(100, Math.round((readPages / goalPages) * 100));
  const loaderRef = useRef(null);
  const [loadingLike, setLoadingLike] = useState(new Set());
  const touchStartY = useRef(0);
  const [feedFilter, setFeedFilter] = useState('all');
  const [followingUids, setFollowingUids] = useState([]);
  const [showFollowModal, setShowFollowModal] = useState(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const uids = await getFollowingUids(user.uid);
      setFollowingUids(uids);
    })();
  }, [user]);

  useEffect(() => {
    const unsub = subscribeFeeds((data) => {
      setFeeds(data);
      const unique = new Set(data.map((f) => f.uid));
      setTotalReaders(unique.size);
    });
    return unsub;
  }, []);

  const displayedFeeds = feedFilter === 'following' && followingUids.length > 0
    ? feeds.filter((f) => followingUids.includes(f.uid))
    : feeds;

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setDisplayCount(PAGE_SIZE);
    setTimeout(() => setRefreshing(false), 600);
  }, []);

  const handleTouchStart = (e) => { touchStartY.current = e.touches[0].clientY; };
  const handleTouchEnd = (e) => {
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    if (dy > 100 && window.scrollY === 0) handleRefresh();
  };

  useEffect(() => {
    if (!loaderRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setDisplayCount((prev) => Math.min(prev + PAGE_SIZE, displayedFeeds.length));
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [displayedFeeds.length]);

  const handleCheer = async (feedId, feedUid) => {
    if (loadingLike.has(feedId)) return;
    setLoadingLike((prev) => new Set(prev).add(feedId));

    confetti({
      particleCount: 30, spread: 60, origin: { y: 0.6 },
      colors: ['#667eea', '#764ba2', '#f093fb'],
    });

    setFeeds((prev) =>
      prev.map((f) => f.id === feedId ? { ...f, likes: (f.likes || 0) + 1 } : f)
    );

    try {
      await likeFeed(feedId);
      if (feedUid && feedUid !== user?.uid) {
        await followUser(user?.uid, feedUid);
        setFollowingUids((prev) => prev.includes(feedUid) ? prev : [...prev, feedUid]);
      }
    } catch {
      setFeeds((prev) =>
        prev.map((f) => f.id === feedId ? { ...f, likes: Math.max(0, (f.likes || 0) - 1) } : f)
      );
    } finally {
      setLoadingLike((prev) => { const n = new Set(prev); n.delete(feedId); return n; });
    }
  };

  const handleFollow = async (targetUid) => {
    if (!user) return;
    if (followingUids.includes(targetUid)) {
      await unfollowUser(user.uid, targetUid);
      setFollowingUids((prev) => prev.filter((u) => u !== targetUid));
    } else {
      await followUser(user.uid, targetUid);
      setFollowingUids((prev) => [...prev, targetUid]);
    }
    setShowFollowModal(null);
  };

  return (
    <div style={styles.container} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      <div style={styles.goalWidget} onClick={() => navigate('/profile')}>
        <div style={styles.goalInfo}>
          <span style={styles.goalLabel}>
            {goalPercent >= 100
              ? '🎉 오늘 목표 달성!'
              : `오늘 목표 달성까지 ${goalPages - readPages}쪽 남았어요!`}
          </span>
        </div>
        <div style={styles.circleWrap}>
          <svg width="52" height="52" viewBox="0 0 52 52">
            <circle cx="26" cy="26" r="22" fill="none" stroke="#eee" strokeWidth="5" />
            <circle cx="26" cy="26" r="22" fill="none" stroke="#667eea" strokeWidth="5"
              strokeDasharray={`${2 * Math.PI * 22}`}
              strokeDashoffset={`${2 * Math.PI * 22 * (1 - goalPercent / 100)}`}
              strokeLinecap="round" transform="rotate(-90, 26, 26)"
              style={{ transition: 'stroke-dashoffset 0.6s ease' }} />
            <text x="26" y="26" textAnchor="middle" dominantBaseline="central"
              fill="#333" fontSize="12" fontWeight="700">{goalPercent}%</text>
          </svg>
        </div>
      </div>

      <div style={styles.banner}>
        <span>🔥 오늘 총 <strong>{totalReaders}명</strong>의 멤버가 독서 완료!</span>
      </div>

      <div style={styles.filterRow}>
        <button style={{
          ...styles.filterBtn,
          background: feedFilter === 'all' ? '#667eea' : '#f0f0f0',
          color: feedFilter === 'all' ? '#fff' : '#666',
        }} onClick={() => setFeedFilter('all')}>🌐 전체</button>
        <button style={{
          ...styles.filterBtn,
          background: feedFilter === 'following' ? '#667eea' : '#f0f0f0',
          color: feedFilter === 'following' ? '#fff' : '#666',
        }} onClick={() => setFeedFilter('following')}>👥 팔로잉</button>
      </div>

      {refreshing && <div style={styles.refreshHint}>🔄 새로고침 완료!</div>}

      <div style={styles.feedList}>
        {displayedFeeds.length === 0 && (
          <div style={styles.empty}>
            <p>아직 독서 기록이 없습니다.</p>
            <p>가장 먼저 독서를 기록해보세요!</p>
          </div>
        )}
        {displayedFeeds.slice(0, displayCount).map((feed) => (
          <div key={feed.id} style={styles.feedCard}>
            <div style={styles.feedHeader}>
              <img
                src={feed.authorPhoto || `https://api.dicebear.com/7.x/thumbs/svg?seed=${feed.authorName}`}
                alt="" style={{ ...styles.avatar, cursor: 'pointer' }}
                onClick={() => navigate(`/user/${feed.uid}`)}
              />
              <div style={styles.feedAuthorInfo}>
                <span style={{ ...styles.nickname, cursor: 'pointer' }} onClick={() => navigate(`/user/${feed.uid}`)}>{feed.authorName}</span>
                <span style={styles.feedType}>
                  {feed.type === 'RECORD' ? '📖 독서 기록' :
                   feed.type === 'COMPLETE' ? '🎉 완독' : '📝 기록'}
                </span>
              </div>
              {feed.uid !== user?.uid && (
                <button style={styles.followBtn}
                  onClick={() => setShowFollowModal(feed.uid)}>
                  {followingUids.includes(feed.uid) ? '팔로잉' : '➕팔로우'}
                </button>
              )}
            </div>

            <div style={styles.feedBody}>
              {feed.bookCover && (
                <img src={feed.bookCover} alt={feed.bookTitle} style={styles.bookThumb} />
              )}
              <div style={styles.feedInfo}>
                <strong style={styles.bookTitle}>{feed.bookTitle}</strong>
                <p style={styles.readInfo}>{feed.content}</p>
              </div>
            </div>

            <div style={styles.feedActions}>
              <button style={{
                ...styles.actionBtn,
                opacity: loadingLike.has(feed.id) ? 0.6 : 1,
              }} onClick={() => handleCheer(feed.id, feed.uid)}
                disabled={loadingLike.has(feed.id)}>
                🔥 응원하기 {feed.likes > 0 && feed.likes}
              </button>
              <button style={styles.actionBtnOutline} onClick={() => navigate('/record')}>
                📖 나도 이 책 읽기
              </button>
            </div>
          </div>
        ))}
        {displayCount < displayedFeeds.length && (
          <div ref={loaderRef} style={styles.loader}>⏳ 더 불러오는 중...</div>
        )}
      </div>

      {showFollowModal && (
        <div style={styles.modalOverlay} onClick={() => setShowFollowModal(null)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <p>{followingUids.includes(showFollowModal) ? '팔로우를 취소할까요?' : '이 유저를 팔로우할까요?'}</p>
            <div style={styles.modalActions}>
              <button style={styles.modalBtn} onClick={() => handleFollow(showFollowModal)}>
                {followingUids.includes(showFollowModal) ? '언팔로우' : '팔로우'}
              </button>
              <button style={{ ...styles.modalBtn, background: '#888' }}
                onClick={() => setShowFollowModal(null)}>취소</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { padding: '16px', paddingBottom: '80px', minHeight: '100vh', background: '#f8f9fa' },
  goalWidget: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '16px', background: '#fff', borderRadius: '14px', marginBottom: '14px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)', cursor: 'pointer',
  },
  goalInfo: {},
  goalLabel: { fontSize: '14px', fontWeight: 600, color: '#444' },
  circleWrap: { flexShrink: 0 },
  banner: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
    padding: '12px', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: '#fff', borderRadius: '12px', marginBottom: '12px', fontSize: '14px', fontWeight: 500,
  },
  filterRow: { display: 'flex', gap: '8px', marginBottom: '14px' },
  filterBtn: {
    padding: '8px 20px', border: 'none', borderRadius: '20px', fontSize: '13px',
    fontWeight: 600, cursor: 'pointer',
  },
  refreshHint: { textAlign: 'center', padding: '8px', color: '#667eea', fontSize: '13px', fontWeight: 600 },
  feedList: { display: 'flex', flexDirection: 'column', gap: '14px' },
  empty: { textAlign: 'center', padding: '60px 20px', color: '#999', fontSize: '15px', lineHeight: '1.8' },
  feedCard: {
    background: '#fff', borderRadius: '14px', padding: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  feedHeader: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' },
  avatar: { width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' },
  feedAuthorInfo: { flex: 1 },
  nickname: { fontWeight: 600, fontSize: '14px', color: '#333', display: 'block' },
  feedType: { fontSize: '11px', color: '#aaa' },
  followBtn: {
    padding: '4px 12px', border: '1px solid #667eea', borderRadius: '14px',
    background: '#fff', color: '#667eea', fontSize: '11px', fontWeight: 600, cursor: 'pointer',
  },
  feedBody: { display: 'flex', gap: '14px', marginBottom: '14px' },
  bookThumb: { width: '60px', height: '86px', borderRadius: '6px', objectFit: 'cover' },
  feedInfo: { flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' },
  bookTitle: { fontSize: '15px', color: '#222' },
  readInfo: { fontSize: '13px', color: '#888', margin: 0 },
  feedActions: { display: 'flex', gap: '8px' },
  actionBtn: {
    padding: '8px 16px', border: 'none', borderRadius: '20px',
    background: 'linear-gradient(135deg, #667eea, #764ba2)',
    color: '#fff', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
  },
  actionBtnOutline: {
    padding: '8px 16px', border: '1.5px solid #667eea', borderRadius: '20px',
    background: '#fff', color: '#667eea', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
  },
  loader: { textAlign: 'center', padding: '16px', color: '#888', fontSize: '13px' },
  modalOverlay: {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    background: 'rgba(0,0,0,0.4)', zIndex: 300,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  modal: {
    background: '#fff', borderRadius: '16px', padding: '24px',
    width: '280px', textAlign: 'center',
  },
  modalActions: { display: 'flex', gap: '8px', marginTop: '16px' },
  modalBtn: {
    flex: 1, padding: '10px', fontSize: '14px', fontWeight: 600,
    color: '#fff', background: '#667eea', border: 'none', borderRadius: '10px', cursor: 'pointer',
  },
};
