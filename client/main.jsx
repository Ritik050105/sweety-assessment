import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SLOTS, todayUTC } from '../server/domain.js';
import './styles.css';
import { Brand, InfoPage, ErrorBoundary } from './InfoPage.jsx';

async function api(path, options = {}) {
  let response;
  try {
    response = await fetch('/api' + path, { credentials: 'same-origin', signal: AbortSignal.timeout(10000), ...options,
      headers: { 'Content-Type': 'application/json', 'X-Sweety-Request': '1', ...options.headers } });
  } catch { throw new Error(options.method ? 'Connection interrupted. Reload the journal to check whether the change was saved before trying again.' : 'Cannot reach Sweety. Check that the server is running, then retry.'); }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => {
    const error = new Error('Could not read the server response. Reload before retrying a change.');
    error.status = response.status;
    throw error;
  });
  if (!response.ok) { const error = new Error(data.error); error.status = response.status; throw error; }
  return data;
}

function Auth({ onLogin }) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    try { onLogin((await api('/auth/' + (register ? 'register' : 'login'), { method: 'POST', body: JSON.stringify(fields) })).user); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <main id="main" tabIndex="-1" className="welcome">
    <section className="intro"><span className="eyebrow">A little clarity, every day</span>
      <h1>Your readings.<br/>One simple journal.</h1>
      <p>Record your daily glucose readings and see your history clearly, from a single day to the whole month.</p>
      <div className="intro-note">Four daily slots · Simple reports · Your private journal</div>
    </section>
    <section className="card auth"><h2>{register ? 'Create your account' : 'Welcome back'}</h2>
      <p className="muted">{register ? 'Start your personal glucose journal.' : 'Log in to open your journal.'}</p>
      <form onSubmit={submit}>
        {register && <label>Name<input name="name" autoComplete="name" required maxLength="100"/></label>}
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength="254"/></label>
        <label>Password<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength="8"/></label>
        {register && <small>At least 8 characters; at most 72 UTF-8 bytes.</small>}
        {error && <p role="alert" className="error">{error}</p>}
        <button disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}</button>
      </form>
      <button className="link" onClick={() => { setRegister(!register); setError(''); }}>
        {register ? 'Already have an account? Log in' : 'New to Sweety? Create an account'}</button>
    </section>
  </main>;
}

function Journal({ user, onLogout }) {
  const [today, setToday] = useState(todayUTC());
  const [date, setDate] = useState(todayUTC());
  const [type, setType] = useState('daily');
  const [readings, setReadings] = useState([]);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({ date, slot: SLOTS[0], value: '' });
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setReport(null); setReadings([]);
    Promise.all([api('/readings?date=' + date), api('/reports?type=' + type + '&date=' + date), api('/auth/me')])
      .then(([list, stats, me]) => { if (active) { setReadings(list.readings); setReport(stats); setToday(me.today); } })
      .catch(e => { if (active) { if (e.status === 401) onLogout(); else setError(e.message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [date, type, revision]);
  function reset(nextDate = date) { setEditing(null); setDraft({ date: nextDate, slot: SLOTS[0], value: '' }); }
  async function save(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      await api('/readings' + (editing ? '/' + editing : ''), {
        method: editing ? 'PUT' : 'POST', body: JSON.stringify({ ...draft, value: draft.value === '' ? '' : Number(draft.value) }) });
      setNotice(editing ? 'Reading updated.' : 'Reading added.');
      setDate(draft.date); reset(draft.date); setRevision(v => v + 1);
    } catch (e) { if (e.status === 401) onLogout(); else setError(e.message); }
    finally { setBusy(false); }
  }
  async function remove(reading) {
    if (!window.confirm('Delete the ' + reading.slot + ' reading for ' + reading.date + '?')) return;
    setBusy(true); setError(''); setNotice('');
    try { await api('/readings/' + reading.id, { method: 'DELETE' }); setNotice('Reading deleted.'); reset(); setRevision(v => v + 1); }
    catch (e) { if (e.status === 401) onLogout(); else setError(e.message); }
    finally { setBusy(false); }
  }
  return <main id="main" tabIndex="-1" className="journal">
    <div className="page-title"><div><span className="eyebrow">Your daily journal</span><h1>Hello, {user.name}.</h1><p className="muted">A clear view of the readings you record.</p></div>
      <label className="date-picker">Selected date (UTC)<input aria-label="Selected date" type="date" min="1900-01-01" max={today} value={date}
        onChange={e => { if (e.target.value) { setDate(e.target.value); reset(e.target.value); setNotice(''); } }}/></label></div>
    {error && <div className="error"><p role="alert">{error}</p><button className="secondary" onClick={() => setRevision(v => v + 1)}>Reload journal</button></div>}
    {notice && <p role="status" className="success">{notice}</p>}
    <section className="card report" aria-busy={loading}>
      <div className="section-title"><h2>Your report</h2><div className="tabs" role="group" aria-label="Report period">
        {[['daily','Daily'],['month-to-date','Month-to-date'],['monthly','Previous month']].map(([key,label]) =>
          <button key={key} className={type === key ? 'active' : ''} aria-pressed={type === key} onClick={() => setType(key)}>{label}</button>)}</div></div>
      <p className="muted">{report ? report.start + ' to ' + report.end + ' · UTC' : loading ? 'Loading your report…' : 'Report unavailable'}</p>
      {report && (report.count ? <div className="stats">
        {[['Average',report.average.toFixed(1),'mg/dL'],['Highest',report.highest,'mg/dL'],['Lowest',report.lowest,'mg/dL'],['Readings',report.count,'recorded']].map(([label,value,unit]) =>
          <div key={label}><span>{label}</span><strong>{value}</strong><small>{unit}</small></div>)}
      </div> : <div className="empty">No readings in this period yet. Add a reading below to begin your journal.</div>)}
      {type === 'daily' && report?.count > 0 && <p className="muted">The daily slot list appears below.</p>}
    </section>
    <div className="columns">
      <section className="card"><div className="section-title"><h2>{editing ? 'Edit reading' : 'Add a reading'}</h2><span className="pill">mg/dL</span></div>
        <form onSubmit={save}>
          <label>Reading date (UTC)<input type="date" required min="1900-01-01" max={today} value={draft.date} onChange={e => setDraft({ ...draft, date:e.target.value })}/></label>
          <label>Time slot<select value={draft.slot} onChange={e => setDraft({ ...draft, slot:e.target.value })}>{SLOTS.map(s => <option key={s}>{s}</option>)}</select></label>
          <label>Glucose value<input id="reading-value" type="number" required min="40" max="600" step="1" inputMode="numeric" placeholder="e.g. 110" value={draft.value} onChange={e => setDraft({ ...draft, value:e.target.value })}/></label>
          <small>Whole numbers from 40 to 600. One reading per slot per date.</small>
          <div className="actions"><button disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add reading'}</button>
          {editing && <button type="button" className="secondary" onClick={() => reset()}>Cancel</button>}</div>
        </form>
      </section>
      <section className="card daily" aria-busy={loading}><div className="section-title"><h2>Daily readings</h2><span className="pill">{readings.length} / 4</span></div>
        <p className="muted">{date} · UTC</p>
        {loading ? <p>Loading readings…</p> : error && !report ? <p>Readings could not be loaded. Use Reload journal to retry.</p> : SLOTS.map(slot => {
          const reading = readings.find(r => r.slot === slot);
          return <div className="reading" key={slot}><div><strong>{slot}</strong><p className={reading ? 'reading-value' : 'muted'}>{reading ? reading.value + ' mg/dL' : 'No reading yet'}</p></div>
            {reading && <div className="row-actions"><button className="link" disabled={busy} onClick={() => { setEditing(reading.id); setDraft(reading); setError(''); setNotice(''); document.getElementById('reading-value').focus(); }}>Edit<span className="sr-only"> {slot}</span></button>
            <button className="link danger" disabled={busy} onClick={() => remove(reading)}>Delete<span className="sr-only"> {slot}</span></button></div>}</div>;
        })}
      </section>
    </div>
  </main>;
}

function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const path = window.location.pathname;
  useEffect(() => {
    if (path !== '/') { setReady(true); return; }
    api('/auth/me').then(r => setUser(r.user)).catch(e => { if (e.status !== 401) setError(e.message); }).finally(() => setReady(true));
  }, []);
  async function logout() { try { await api('/auth/logout', { method:'POST' }); setUser(null); } catch (e) { setError(e.message); } }
  return <><a className="skip-link" href="#main">Skip to content</a>
    <header><Brand/><span className="header-note">Glucose journal</span>{user && <button className="secondary" onClick={logout}>Log out</button>}</header>
    {error && <div className="error global-error"><p role="alert">{error}</p><button className="secondary" onClick={() => window.location.reload()}>Retry connection</button></div>}
    {path !== '/' ? <InfoPage path={path}/> : !ready ? <main id="main" tabIndex="-1"><p role="status">Opening Sweety…</p></main> : user ? <Journal user={user} onLogout={() => setUser(null)}/> : <Auth onLogin={u => { setUser(u); setError(''); }}/>}
    <footer><p>Assignment demo · Use synthetic data only · No medical advice</p><nav aria-label="Demo information"><a href="/privacy">Privacy & cookies</a><a href="/terms">Demo terms</a></nav></footer></>;
}
createRoot(document.getElementById('root')).render(<ErrorBoundary><App/></ErrorBoundary>);
