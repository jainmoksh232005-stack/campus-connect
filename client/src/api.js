export async function api(path, method = 'GET', body) {
  const t = localStorage.getItem('token');
  const r = await fetch('/api' + path, {
    method,
    body: body && JSON.stringify(body),
    headers: {
      'Content-Type': 'application/json',
      ...(t && { Authorization: 'Bearer ' + t }),
    },
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || 'Request failed');
  return d;
}
