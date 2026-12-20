import { useState } from 'react';
import { STATUSES } from '../constants.js';

const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export default function ApplicationForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    company: initial?.company || '',
    role: initial?.role || '',
    status: initial?.status || 'applied',
    location: initial?.location || '',
    jobUrl: initial?.jobUrl || '',
    appliedDate: toDateInput(initial?.appliedDate) || toDateInput(new Date()),
    followUpDate: toDateInput(initial?.followUpDate) || '',
    notes: initial?.notes || '',
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    if (!form.company.trim() || !form.role.trim()) {
      setError('Company and role are required.');
      return;
    }
    setSaving(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err.message);
      if (err.details) setFieldErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])));
      setSaving(false);
    }
  }

  const field = (name, label, props = {}) => (
    <label>
      {label}
      <input name={name} value={form[name]} onChange={onChange} {...props} />
      {fieldErrors[name] && <small className="field-error">{fieldErrors[name]}</small>}
    </label>
  );

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <form className="card modal" onSubmit={submit} onClick={(e) => e.stopPropagation()} noValidate>
        <h3>{initial ? 'Edit application' : 'New application'}</h3>
        {error && <div className="alert">{error}</div>}
        <div className="grid-2">
          {field('company', 'Company *')}
          {field('role', 'Role *')}
          <label>
            Status
            <select name="status" value={form.status} onChange={onChange}>
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </label>
          {field('appliedDate', 'Applied on', { type: 'date' })}
          {field('followUpDate', 'Follow-up date', { type: 'date' })}
          {field('location', 'Location')}
          {field('jobUrl', 'Job link', { placeholder: 'https://…' })}
        </div>
        <label>
          Notes
          <textarea name="notes" rows="3" value={form.notes} onChange={onChange} />
        </label>
        <div className="row-end">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="btn" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}
