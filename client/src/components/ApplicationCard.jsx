import { STATUSES } from '../constants.js';

export default function ApplicationCard({ app, onStatusChange, onEdit, onDelete }) {
  return (
    <article className="card app-card">
      <div className="app-main">
        <h3>{app.role}</h3>
        <p>
          {app.company}
          {app.location && <span className="muted"> · {app.location}</span>}
        </p>
        <p className="muted small">
          Applied {new Date(app.appliedDate).toLocaleDateString()}
          {app.jobUrl && (
            <>
              {' · '}
              <a href={app.jobUrl} target="_blank" rel="noreferrer noopener">Job link</a>
            </>
          )}
        </p>
        {app.notes && <p className="notes">{app.notes}</p>}
      </div>
      <div className="app-actions">
        <select
          className={`badge badge-${app.status}`}
          value={app.status}
          onChange={(e) => onStatusChange(app, e.target.value)}
          aria-label="Change status"
        >
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <button className="btn btn-ghost" onClick={() => onEdit(app)}>Edit</button>
        <button className="btn btn-danger" onClick={() => onDelete(app)}>Delete</button>
      </div>
    </article>
  );
}
