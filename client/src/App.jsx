import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from './api';
import { Events, Timetable, Resources, Users, Analytics, StudentSummary, MyStaffPct, MarkStaff } from './More';

const useLoad = (path) => {
  const [data, setData] = useState(null);
  const load = () => api(path).then(setData).catch(() => setData([]));
  useEffect(() => { load(); }, []);
  return [data, load];
};

const userFromToken = () => {
  const t = localStorage.getItem('token'), u = JSON.parse(localStorage.getItem('user') || 'null');
  return t && u ? { ...u, id: JSON.parse(atob(t.split('.')[1])).id } : null;
};

function Login({ onAuth }) {
  const [reg, setReg] = useState(false), [f, setF] = useState({}), [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    try {
      const d = await api(reg ? '/auth/register' : '/auth/login', 'POST', f);
      localStorage.setItem('token', d.token); localStorage.setItem('user', JSON.stringify(d.user)); onAuth(userFromToken());
    } catch (x) { setErr(x.message); }
  };
  return (
    <div className="login">
      <h1>Campus Connect</h1><p className="muted">Notices, study groups and attendance in one place.</p>
      <form onSubmit={submit}>
        {reg && <input placeholder="Full name" onChange={set('name')} />}
        {reg && <input placeholder="Department" onChange={set('department')} />}
        <input placeholder="College email" type="email" onChange={set('email')} />
        <input placeholder="Password" type="password" onChange={set('password')} />
        {err && <div className="err">{err}</div>}
        <button className="btn">{reg ? 'Create account' : 'Log in'}</button>
        <button type="button" className="btn alt" onClick={() => setReg(!reg)}>{reg ? 'I already have an account' : 'New student? Sign up'}</button>
      </form>
    </div>
  );
}

function Notices({ user }) {
  const [list, load] = useLoad('/notices'), [f, setF] = useState({ title: '', body: '' });
  const canPost = user.role !== 'student';
  const add = async (e) => { e.preventDefault(); await api('/notices', 'POST', f); setF({ title: '', body: '' }); load(); };
  return (<>
    <h2>Notice board</h2>
    {canPost && <form className="card" onSubmit={add}>
      <input placeholder="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required />
      <textarea placeholder="Write the notice" rows="3" style={{ margin: '8px 0' }} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} required />
      <button className="btn">Post notice</button></form>}
    {list?.length === 0 && <p className="muted">No notices yet.</p>}
    {list?.map((n) => <div className="card" key={n._id}>
      <div className="row"><h3 style={{ flex: 1 }}>{n.title}</h3>
        {canPost && <button className="btn del" onClick={() => api('/notices/' + n._id, 'DELETE').then(load)}>Delete</button>}</div>
      <p>{n.body}</p><span className="muted">{n.author?.name} · {new Date(n.createdAt).toLocaleDateString()}</span></div>)}
  </>);
}

function Groups({ user }) {
  const [list, load] = useLoad('/groups'), [f, setF] = useState({ name: '', subject: '' }), [msg, setMsg] = useState({});
  useEffect(() => { const sock = io(); sock.on('group:update', load); return () => sock.disconnect(); }, []);
  const mine = (g) => g.members.includes(user.id);
  const create = async (e) => { e.preventDefault(); await api('/groups', 'POST', f); setF({ name: '', subject: '' }); load(); };
  const send = async (g) => { await api(`/groups/${g._id}/posts`, 'POST', { text: msg[g._id] }); setMsg({ ...msg, [g._id]: '' }); load(); };
  return (<>
    <h2>Study groups</h2>
    <form className="card row" onSubmit={create}>
      <input placeholder="Group name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
      <input placeholder="Subject" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} required />
      <button className="btn">Create group</button></form>
    {list?.length === 0 && <p className="muted">No groups yet. Create the first one.</p>}
    {list?.map((g) => <div className="card" key={g._id}>
      <div className="row"><div style={{ flex: 1 }}><h3>{g.name}</h3><span className="muted">{g.subject} · {g.members.length} members</span></div>
        {!mine(g) && <button className="btn" onClick={() => api(`/groups/${g._id}/join`, 'POST').then(load)}>Join group</button>}</div>
      {mine(g) && <>
        {g.posts.map((p, i) => <div className="post" key={i}><b>{p.author?.name}</b>: {p.text}</div>)}
        <div className="row" style={{ marginTop: 8 }}>
          <input placeholder="Message the group" value={msg[g._id] || ''} onChange={(e) => setMsg({ ...msg, [g._id]: e.target.value })} />
          <button className="btn" onClick={() => msg[g._id] && send(g)}>Send</button></div></>}
    </div>)}
  </>);
}

function MyAttendance() {
  const [rows] = useLoad('/attendance/me');
  return (<>
    <h2>My attendance</h2>
    {rows?.length === 0 && <p className="muted">No attendance recorded yet.</p>}
    {rows?.map((r) => { const p = Math.round((r.present / r.total) * 100);
      return <div className="card" key={r.subject}><div className="row"><h3 style={{ flex: 1 }}>{r.subject}</h3><b>{p}%</b></div>
        <span className="muted">{r.present} of {r.total} classes attended{p < 75 && ' · below the 75% requirement'}</span>
        <div className="bar"><i className={p < 75 ? 'low' : ''} style={{ width: p + '%' }} /></div></div>; })}
  </>);
}

function MarkAttendance() {
  const [students] = useLoad('/students'), [subject, setSubject] = useState(''), [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [absent, setAbsent] = useState({}), [saved, setSaved] = useState(false);
  const save = async () => {
    await api('/attendance', 'POST', { subject, date, records: students.map((s) => ({ student: s._id, present: !absent[s._id] })) });
    setSaved(true); setTimeout(() => setSaved(false), 2500);
  };
  return (<>
    <h2>Mark attendance</h2>
    <div className="card">
      <div className="row"><input placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
      {students?.map((s) => <label className="post row" key={s._id}>
        <input type="checkbox" style={{ width: 18, flex: 'none' }} checked={!absent[s._id]} onChange={() => setAbsent({ ...absent, [s._id]: !absent[s._id] })} />
        {s.name} <span className="muted">{s.department}</span></label>)}
      <button className="btn" style={{ marginTop: 12 }} disabled={!subject} onClick={save}>Save attendance</button>
      {saved && <span className="muted"> Saved.</span>}
    </div></>);
}

const Attendance = ({ user }) => user.role === 'student' ? <MyAttendance /> : (<>
  {user.role === 'faculty' ? <MyStaffPct /> : <MarkStaff />}<MarkAttendance /><StudentSummary /></>);

function Overview() {
  const [s] = useLoad('/stats');
  return (<><h2>Overview</h2><div className="stats">
    {s && !Array.isArray(s) && Object.entries(s).map(([k, v]) => <div className="card" key={k}><b>{v}</b><span className="muted">{k}</span></div>)}
  </div></>);
}

export default function App() {
  const [user, setUser] = useState(userFromToken), [tab, setTab] = useState('Notices');
  if (!user) return <Login onAuth={setUser} />;
  const tabs = ['Notices', 'Events', 'Timetable', 'Resources', 'Groups', 'Attendance', ...(user.role === 'admin' ? ['Users', 'Analytics', 'Overview'] : [])];
  const View = { Notices, Events, Timetable, Resources, Groups, Attendance, Users, Analytics, Overview }[tab];
  return (
    <div className="shell">
      <nav className="side"><h1>Campus Connect</h1>
        {tabs.map((t) => <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}
        <div className="who">{user.name} ({user.role})<br />
          <button onClick={() => { localStorage.clear(); setUser(null); }}>Log out</button></div></nav>
      <main><View user={user} /></main>
    </div>
  );
}
