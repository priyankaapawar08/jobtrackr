import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import StatsBar from '../components/StatsBar.jsx';
import ApplicationCard from '../components/ApplicationCard.jsx';
import ApplicationForm from '../components/ApplicationForm.jsx';

const PAGE_SIZE = 6;

export default function Dashboard() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState(''); // debounced search value
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | application

  // Debounce the search box so we don't call the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const params = { page, limit: PAGE_SIZE, sort };
      if (status) params.status = status;
      if (query) params.q = query;
      const [list, s] = await Promise.all([api.listApplications(params), api.stats()]);
      setItems(list.data);
      setPagination(list.pagination);
      setStats(s.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, status, query, sort]);

  useEffect(() => {
    load();
  }, [load]);

  async function save(form) {
    const payload = { ...form, appliedDate: form.appliedDate || undefined };
    if (editing === 'new') await api.createApplication(payload);
    else await api.updateApplication(editing._id, payload);
    setEditing(null);
    load();
  }

  async function changeStatus(app, newStatus) {
    try {
      await api.updateApplication(app._id, { status: newStatus });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(app) {
    if (!window.confirm(`Delete "${app.role}" at ${app.company}?`)) return;
    try {
      await api.deleteApplication(app._id);
      // If we deleted the last item on a page, step back one page.
      if (items.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (err) {
      setError(err.message);
    }
  }

  const pickStatus = (s) => {
    setStatus(s);
    setPage(1);
  };

  return (
    <>
      <div className="toolbar">
        <h2>My applications</h2>
        <button className="btn" onClick={() => setEditing('new')}>+ Add application</button>
      </div>

      <StatsBar stats={stats} active={status} onSelect={pickStatus} />

      <div className="filters">
        <input
          type="search"
          placeholder="Search company or role…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="company">Company A–Z</option>
        </select>
      </div>

      {error && <div className="alert">{error}</div>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && !error && items.length === 0 && (
        <div className="card empty">
          <p>{status || query ? 'No applications match your filters.' : 'No applications yet. Add your first one!'}</p>
        </div>
      )}

      <div className="list">
        {items.map((app) => (
          <ApplicationCard
            key={app._id}
            app={app}
            onStatusChange={changeStatus}
            onEdit={setEditing}
            onDelete={remove}
          />
        ))}
      </div>

      {pagination.pages > 1 && (
        <div className="pager">
          <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
          <span className="muted">Page {pagination.page} of {pagination.pages}</span>
          <button className="btn btn-ghost" disabled={page >= pagination.pages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}

      {editing && (
        <ApplicationForm
          initial={editing === 'new' ? null : editing}
          onSubmit={save}
          onCancel={() => setEditing(null)}
        />
      )}
    </>
  );
}
