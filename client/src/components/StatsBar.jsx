import { STATUSES } from '../constants.js';

export default function StatsBar({ stats, active, onSelect }) {
  if (!stats) return null;
  return (
    <div className="stats">
      <button className={`stat ${active === '' ? 'active' : ''}`} onClick={() => onSelect('')}>
        <span className="stat-num">{stats.total}</span>
        <span>All</span>
      </button>
      {STATUSES.map((s) => (
        <button
          key={s.value}
          className={`stat ${active === s.value ? 'active' : ''}`}
          onClick={() => onSelect(s.value)}
        >
          <span className="stat-num">{stats.byStatus[s.value]}</span>
          <span>{s.label}</span>
        </button>
      ))}
    </div>
  );
}
