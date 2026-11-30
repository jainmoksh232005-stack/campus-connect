import { useEffect, useRef, useState } from 'react';
import { api } from './api';

const useLoad = (path) => {
  const [data, setData] = useState(null);
  const load = () => api(path).then(setData).catch(() => setData([]));
  useEffect(() => { load(); }, []);
  return [data, load];
};

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function Events({ user }) {
  const [list, load] = useLoad('/events');
  const [f, setF] = useState({ title: '', date: '', venue: '', description: '' });
  const canPost = user.role !== 'student';

  const add = async (e) => {
    e.preventDefault();
    await api('/events', 'POST', f);
    setF({ title: '', date: '', venue: '', description: '' });
    load();
  };

  return (<>
    <h2>Events</h2>
    {canPost && (
      <form className="card row" onSubmit={add}>
        <input placeholder="Event title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required />
        <input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} required />
        <input placeholder="Venue" value={f.venue} onChange={(e) => setF({ ...f, venue: e.target.value })} required />
        <input placeholder="Short description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <button className="btn">Add event</button>
      </form>
    )}
    {list?.length === 0 && <p className="muted">No events yet.</p>}
    {list?.map((ev) => {
      const joined = (ev.attendees || []).includes(user.id);
      return (
        <div className="card" key={ev._id}>
          <div className="row">
            <div style={{ flex: 1 }}>
              <h3>{ev.title}</h3>
              <span className="muted">{ev.date} · {ev.venue} · {(ev.attendees || []).length} registered</span>
            </div>
            <button className={joined ? 'btn alt' : 'btn'} onClick={() => api(`/events/${ev._id}/register`, 'POST').then(load)}>
              {joined ? 'Cancel registration' : 'Register'}
            </button>
            {canPost && (
              <button className="btn del" onClick={() => api('/events/' + ev._id, 'DELETE').then(load)}>Delete</button>
            )}
          </div>
          {ev.description && <p style={{ marginTop: 8 }}>{ev.description}</p>}
        </div>
      );
    })}
  </>);
}

export function Timetable({ user }) {
  const [list, load] = useLoad('/timetable');
  const [f, setF] = useState({ day: 'Mon', time: '', subject: '', room: '', teacher: '' });
  const canPost = user.role !== 'student';

  const add = async (e) => {
    e.preventDefault();
    await api('/timetable', 'POST', f);
    setF({ day: f.day, time: '', subject: '', room: '', teacher: '' });
    load();
  };

  const grouped = DAYS
    .map((day) => ({ day, slots: (list || []).filter((s) => s.day === day) }))
    .filter((g) => g.slots.length > 0);

  return (<>
    <h2>Timetable</h2>
    {canPost && (
      <form className="card row" onSubmit={add}>
        <select value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })}>
          {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <input placeholder="Time (09:00-10:00)" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} required />
        <input placeholder="Subject" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} required />
        <input placeholder="Room" value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} required />
        <input placeholder="Teacher" value={f.teacher} onChange={(e) => setF({ ...f, teacher: e.target.value })} required />
        <button className="btn">Add class</button>
      </form>
    )}
    {list?.length === 0 && <p className="muted">No timetable slots yet.</p>}
    {grouped.map((g) => (
      <div className="card" key={g.day}>
        <h3>{g.day}</h3>
        {g.slots.map((s) => (
          <div className="post row" key={s._id}>
            <b style={{ minWidth: 100 }}>{s.time}</b>
            <span style={{ flex: 1 }}>{s.subject} · {s.room} · {s.teacher}</span>
            {canPost && (
              <button className="btn del" onClick={() => api('/timetable/' + s._id, 'DELETE').then(load)}>Remove</button>
            )}
          </div>
        ))}
      </div>
    ))}
  </>);
}

export function Resources({ user }) {
  const [list, load] = useLoad('/resources');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [file, setFile] = useState(null);
  const [err, setErr] = useState('');
  const fileRef = useRef(null);
  const canDelete = user.role !== 'student';

  const upload = async (e) => {
    e.preventDefault();
    setErr('');
    if (!file) { setErr('Choose a file to upload'); return; }
    const fd = new FormData();
    fd.append('title', title);
    fd.append('subject', subject);
    fd.append('file', file);
    try {
      const r = await fetch('/api/resources', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
        body: fd,
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Upload failed');
      setTitle('');
      setSubject('');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      load();
    } catch (x) {
      setErr(x.message);
    }
  };

  return (<>
    <h2>Files &amp; notes</h2>
    <form className="card row" onSubmit={upload}>
      <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
      <input placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} required />
      <input ref={fileRef} type="file" onChange={(e) => setFile(e.target.files[0] || null)} />
      <button className="btn">Upload</button>
    </form>
    {err && <div className="err">{err}</div>}
    {list?.length === 0 && <p className="muted">No shared files yet.</p>}
    {list?.map((r) => (
      <div className="card row" key={r._id}>
        <div style={{ flex: 1 }}>
          <h3>{r.title}</h3>
          <span className="muted">{r.subject} · {r.uploader?.name || 'User'} · {new Date(r.createdAt).toLocaleDateString()}</span>
        </div>
        <a className="btn" href={`/uploads/${r.file}`} target="_blank" rel="noreferrer" download>Download</a>
        {canDelete && (
          <button className="btn del" onClick={() => api('/resources/' + r._id, 'DELETE').then(load)}>Delete</button>
        )}
      </div>
    ))}
  </>);
}

export function Users() {
  const [list, load] = useLoad('/users');
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'student', department: '' });
  const [err, setErr] = useState('');

  const add = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await api('/users', 'POST', f);
      setF({ name: '', email: '', password: '', role: 'student', department: '' });
      load();
    } catch (x) {
      setErr(x.message);
    }
  };

  const remove = async (id) => {
    setErr('');
    try {
      await api('/users/' + id, 'DELETE');
      load();
    } catch (x) {
      setErr(x.message);
    }
  };

  return (<>
    <h2>Users</h2>
    <form className="card row" onSubmit={add}>
      <input placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
      <input placeholder="Email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
      <input placeholder="Password" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
      <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
        <option value="student">student</option>
        <option value="faculty">faculty</option>
        <option value="admin">admin</option>
      </select>
      <input placeholder="Department" value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} />
      <button className="btn">Create user</button>
    </form>
    {err && <div className="err">{err}</div>}
    {list?.map((u) => (
      <div className="card row" key={u._id}>
        <div style={{ flex: 1 }}>
          <b>{u.name}</b> <span className="muted">({u.role})</span>
          <div className="muted">{u.email}{u.department ? ' · ' + u.department : ''}</div>
        </div>
        <button className="btn del" onClick={() => remove(u._id)}>Delete</button>
      </div>
    ))}
  </>);
}

function PctCard({ item }) {
  return (
    <div className="card">
      <div className="row">
        <h3 style={{ flex: 1 }}>{item.name}</h3>
        <b>{item.pct}%</b>
      </div>
      <span className="muted">
        {item.present} of {item.total} recorded{item.pct < 75 ? ' · below 75%' : ''}
      </span>
      <div className="bar">
        <i className={item.pct < 75 ? 'low' : ''} style={{ width: item.pct + '%' }} />
      </div>
    </div>
  );
}

export function StudentSummary() {
  const [rows] = useLoad('/attendance/summary');
  return (<>
    <h2>Student attendance report</h2>
    {rows?.length === 0 && <p className="muted">No attendance recorded yet.</p>}
    {rows?.map((s) => <PctCard key={s.name} item={s} />)}
  </>);
}

export function MyStaffPct() {
  const [d] = useLoad('/staff-attendance/me');
  return (<>
    <h2>My attendance</h2>
    {d && !Array.isArray(d) && (
      <div className="card">
        <div className="row">
          <h3 style={{ flex: 1 }}>Faculty attendance</h3>
          <b>{d.pct}%</b>
        </div>
        <span className="muted">{d.present} of {d.total} days recorded</span>
        <div className="bar">
          <i className={d.pct < 75 ? 'low' : ''} style={{ width: d.pct + '%' }} />
        </div>
      </div>
    )}
  </>);
}

export function MarkStaff() {
  const [users] = useLoad('/users');
  const [summary, loadSummary] = useLoad('/staff-attendance/summary');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [absent, setAbsent] = useState({});
  const [saved, setSaved] = useState(false);

  const teachers = (users || []).filter((u) => u.role === 'faculty');

  const save = async () => {
    await api('/staff-attendance', 'POST', {
      date,
      records: teachers.map((t) => ({ staff: t._id, present: !absent[t._id] })),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    loadSummary();
  };

  return (<>
    <h2>Mark teacher attendance</h2>
    <div className="card">
      <div className="row">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      {teachers.length === 0 && <p className="muted" style={{ marginTop: 8 }}>No faculty accounts found.</p>}
      {teachers.map((t) => (
        <label className="post row" key={t._id}>
          <input
            type="checkbox"
            style={{ width: 18, flex: 'none' }}
            checked={!absent[t._id]}
            onChange={() => setAbsent({ ...absent, [t._id]: !absent[t._id] })}
          />
          {t.name} <span className="muted">{t.department}</span>
        </label>
      ))}
      <button className="btn" style={{ marginTop: 12 }} disabled={teachers.length === 0} onClick={save}>
        Save teacher attendance
      </button>
      {saved && <span className="muted"> Saved.</span>}
    </div>
    <h2>Teacher attendance report</h2>
    {summary?.length === 0 && <p className="muted">No teacher attendance recorded yet.</p>}
    {summary?.map((t) => <PctCard key={t.name} item={t} />)}
  </>);
}

export function Analytics() {
  const [d] = useLoad('/analytics');
  const [stats] = useLoad('/stats');
  const lowStudents = (d?.students || []).filter((s) => s.pct < 75);

  return (<>
    <h2>Analytics</h2>
    {stats && !Array.isArray(stats) && (
      <div className="stats" style={{ marginBottom: 16 }}>
        {Object.entries(stats).map(([k, v]) => (
          <div className="card" key={k}><b>{v}</b><span className="muted">{k}</span></div>
        ))}
      </div>
    )}
    <h3>Attendance by subject</h3>
    {d?.subjects?.length === 0 && <p className="muted">No subject attendance yet.</p>}
    {d?.subjects?.map((s) => <PctCard key={s.name} item={s} />)}

    <h3 style={{ marginTop: 16 }}>Teacher attendance</h3>
    {d?.staff?.length === 0 && <p className="muted">No teacher attendance yet.</p>}
    {d?.staff?.map((t) => <PctCard key={t.name} item={t} />)}

    <h3 style={{ marginTop: 16 }}>Students below 75%</h3>
    {lowStudents.length === 0 && <p className="muted">No students below 75%.</p>}
    {lowStudents.map((s) => (
      <div className="card row" key={s.name}>
        <span style={{ flex: 1 }}>{s.name}</span>
        <b>{s.pct}%</b>
      </div>
    ))}
  </>);
}
