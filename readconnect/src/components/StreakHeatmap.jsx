import { useMemo } from 'react';

export default function StreakHeatmap({ dates, months = 6 }) {
  const cells = useMemo(() => {
    const today = new Date();
    const result = [];
    const dateSet = new Set(dates || []);
    const totalDays = months * 30;
    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      const count = dateSet.has(key) ? 1 : 0;
      result.push({ date: key, count, day: d.getDay() });
    }
    return result;
  }, [dates, months]);

  const weeks = useMemo(() => {
    const w = [];
    let week = [];
    cells.forEach((c, i) => {
      week.push(c);
      if (c.day === 6 || i === cells.length - 1) {
        w.push(week);
        week = [];
      }
    });
    return w;
  }, [cells]);

  const getColor = (count) => {
    if (count === 0) return '#ebedf0';
    return '#667eea';
  };

  return (
    <div style={styles.wrap}>
      <h3 style={styles.title}>📅 독서 히트맵</h3>
      <div style={styles.heatmap}>
        <div style={styles.labels}>
          {['', '월', '', '수', '', '금', ''].map((l, i) => (
            <span key={i} style={styles.dayLabel}>{l}</span>
          ))}
        </div>
        <div style={styles.grid}>
          {weeks.map((week, wi) => (
            <div key={wi} style={styles.weekCol}>
              {week.map((cell, ci) => (
                <div
                  key={ci}
                  style={{
                    ...styles.cell,
                    background: getColor(cell.count),
                    opacity: cell.count > 0 ? 1 : 0.6,
                  }}
                  title={`${cell.date}: ${cell.count > 0 ? '✅ 독서함' : '❌'}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div style={styles.legend}>
        <span style={styles.legendLabel}>Less</span>
        <div style={{ ...styles.legendCell, background: '#ebedf0' }} />
        <div style={{ ...styles.legendCell, background: '#667eea' }} />
        <span style={styles.legendLabel}>More</span>
      </div>
    </div>
  );
}

const styles = {
  wrap: {
    background: '#fff', borderRadius: '14px', padding: '16px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)', marginBottom: '16px',
    overflowX: 'auto',
  },
  title: { fontSize: '15px', fontWeight: 600, marginBottom: '12px', color: '#444' },
  heatmap: { display: 'flex', gap: '4px' },
  labels: { display: 'flex', flexDirection: 'column', gap: '3px', marginRight: '4px' },
  dayLabel: { fontSize: '9px', color: '#aaa', height: '12px', lineHeight: '12px' },
  grid: { display: 'flex', gap: '3px' },
  weekCol: { display: 'flex', flexDirection: 'column', gap: '3px' },
  cell: {
    width: '12px', height: '12px', borderRadius: '3px',
    transition: 'all 0.2s',
  },
  legend: {
    display: 'flex', alignItems: 'center', gap: '4px',
    justifyContent: 'flex-end', marginTop: '8px',
  },
  legendCell: { width: '10px', height: '10px', borderRadius: '2px' },
  legendLabel: { fontSize: '10px', color: '#aaa', margin: '0 2px' },
};
