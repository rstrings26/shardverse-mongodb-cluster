// On your own computer the API runs on port 3000; when hosted (Vercel) it is on the same site.
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const API = LOCAL ? 'http://localhost:3000/api' : '/api';
const SUBTITLE = LOCAL
  ? 'Records stored across a MongoDB sharded cluster and served through mongos.'
  : 'Online demo of the student directory.';

const $ = (id) => document.getElementById(id);
const state = { page: 1, totalPages: 1, editingId: null, deletingId: null, busy: 0 };

// ---------- helpers ----------
function showMessage(text, type = 'success') {
  const el = $('message');
  el.textContent = text;
  el.className = 'message ' + type;
  el.hidden = false;
  clearTimeout(showMessage.t);
  if (type === 'success') showMessage.t = setTimeout(() => (el.hidden = true), 5000);
}

function setBusy(on) {
  state.busy += on ? 1 : -1;
  const busy = state.busy > 0;
  $('loading').hidden = !busy;
  ['btn-save', 'btn-add', 'btn-confirm-yes'].forEach((id) => ($(id).disabled = busy));
}

// Returns { ok, status, body }. Never throws; network failure becomes a friendly error.
async function api(path, options = {}) {
  setBusy(true);
  try {
    const res = await fetch(API + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    let body = null;
    try { body = await res.json(); } catch { /* empty body */ }
    return { ok: res.ok, status: res.status, body };
  } catch {
    return { ok: false, status: 0, body: { error: 'Cannot reach the server. Check that the API is running.' } };
  } finally {
    setBusy(false);
  }
}

const friendly = (r) => r.body?.error || 'Something went wrong. Please try again.';

// ---------- health ----------
async function checkHealth() {
  const dot = $('status-dot'), text = $('status-text');
  try {
    const res = await fetch(API + '/health');
    const b = await res.json();
    document.body.classList.toggle('read-only', Boolean(b.readOnly));
    if (res.ok) { dot.className = 'dot dot-ok'; text.textContent = 'API running · MongoDB connected'; }
    else { dot.className = 'dot dot-warn'; text.textContent = 'API running · MongoDB unreachable'; }
  } catch {
    dot.className = 'dot dot-bad'; text.textContent = 'API offline';
  }
}

// ---------- department allocation (right panel) ----------
async function count(query) {
  try { const r = await fetch(`${API}/students?limit=1${query}`); const b = await r.json(); return r.ok ? b.total : null; } catch { return null; }
}

async function loadStats() {
  const [total, cs, se] = await Promise.all([count(''), count('&department=CS'), count('&department=SE')]);
  if (total === null) return;
  $('stat-total').textContent = total.toLocaleString();
  const other = Math.max(0, total - cs - se);
  const rows = [
    { key: 'CS', name: 'Computer Science', n: cs, filter: 'CS' },
    { key: 'SE', name: 'Software Engineering', n: se, filter: 'SE' },
    { key: 'Other', name: 'Other departments', n: other, filter: null }
  ];
  const ul = $('alloc'); ul.innerHTML = '';
  for (const r of rows) {
    const pct = total ? Math.round((r.n / total) * 100) : 0;
    const li = document.createElement('li');
    const btn = document.createElement('button'); btn.type = 'button';
    btn.setAttribute('aria-label', r.filter ? `Filter by ${r.key}: ${r.n} students, ${pct} percent` : `${r.name}: ${r.n} students, ${pct} percent`);
    const dots = document.createElement('div'); dots.className = 'dots'; dots.setAttribute('aria-hidden', 'true');
    const on = Math.round((pct / 100) * 40);
    for (let i = 0; i < 40; i++) { const d = document.createElement('i'); if (i < on) d.className = 'on'; dots.appendChild(d); }
    const mid = document.createElement('div');
    const p = document.createElement('div');
    const pc = document.createElement('span'); pc.className = 'alloc-pct'; pc.textContent = pct + '%';
    const nm = document.createElement('span'); nm.className = 'alloc-name'; nm.textContent = r.key;
    p.append(pc, nm);
    const ds = document.createElement('span'); ds.className = 'alloc-desc'; ds.textContent = `${r.n.toLocaleString()} students · ${r.name}`;
    mid.append(p, ds);
    const ar = document.createElement('span'); ar.className = 'alloc-arrow'; ar.textContent = r.filter ? '›' : ''; ar.setAttribute('aria-hidden', 'true');
    btn.append(dots, mid, ar);
    if (r.filter) btn.addEventListener('click', () => { $('filter-dept').value = r.filter; reload(); $('directory').scrollIntoView({ behavior: 'smooth' }); });
    li.appendChild(btn); ul.appendChild(li);
  }
}

// ---------- list ----------
async function loadStudents() {
  const params = new URLSearchParams({
    page: state.page,
    limit: $('page-size').value
  });
  const name = $('search').value.trim(), dept = $('filter-dept').value;
  if (name) params.set('name', name);
  if (dept) params.set('department', dept);

  const r = await api('/students?' + params);
  const tbody = $('rows');
  tbody.innerHTML = '';
  if (!r.ok) {
    showMessage(friendly(r), 'error');
    $('hero-sub').textContent = 'Student records are unavailable right now.';
    tbody.innerHTML = '<tr><td colspan="7" class="empty">Could not load students.</td></tr>';
    return;
  }
  const { data, page, totalPages, total } = r.body;
  state.page = page; state.totalPages = totalPages;
  if (!data.length) tbody.innerHTML = '<tr><td colspan="7" class="empty">No students found.</td></tr>';
  for (const s of data) tbody.appendChild(rowFor(s));
  $('page-info').textContent = `Page ${page} of ${totalPages} · ${total} students`;
  const filtered = $('search').value.trim() || $('filter-dept').value;
  $('hero-sub').textContent = filtered ? `${total} student${total === 1 ? ' matches' : 's match'} your search and filters.` : SUBTITLE;
  $('prev').disabled = page <= 1;
  $('next').disabled = page >= totalPages;
}

function cell(text, cls) { const td = document.createElement('td'); td.textContent = text; if (cls) td.className = cls; return td; } // textContent => no XSS

const initials = (name) => String(name).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

function rowFor(s) {
  const tr = document.createElement('tr');
  tr.appendChild(cell(s.studentId, 'num'));

  const who = document.createElement('td');
  const wrap = document.createElement('div'); wrap.className = 'who';
  const av = document.createElement('span'); av.className = 'avatar'; av.textContent = initials(s.name); av.setAttribute('aria-hidden', 'true');
  const nm = document.createElement('span'); nm.textContent = s.name;
  wrap.append(av, nm); who.appendChild(wrap); tr.appendChild(who);

  const dep = document.createElement('td');
  const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = s.department; dep.appendChild(tag); tr.appendChild(dep);

  tr.appendChild(cell(s.semester, 'num'));
  tr.appendChild(cell(s.email));

  const gp = document.createElement('td');
  const g = document.createElement('span'); g.className = 'gpa'; g.textContent = Number(s.cgpa).toFixed(2);
  g.style.setProperty('--c', s.cgpa >= 3 ? '#1fb86a' : s.cgpa >= 2 ? '#f5a623' : '#e5484d');
  gp.appendChild(g); tr.appendChild(gp);

  const td = document.createElement('td'); td.className = 'actions';
  td.append(
    button('View', () => viewStudent(s.studentId), `View student ${s.studentId}`),
    button('Edit', () => openForm(s), `Edit student ${s.studentId}`),
    button('Delete', () => askDelete(s), `Delete student ${s.studentId}`, 'btn-danger')
  );
  tr.appendChild(td);
  return tr;
}

function button(label, onClick, aria, extra = '') {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = label; b.className = `btn btn-sm ${extra}`.trim();
  b.setAttribute('aria-label', aria); b.addEventListener('click', onClick);
  return b;
}

// ---------- view (GET /students/:id) ----------
async function viewStudent(id) {
  const r = await api('/students/' + id);
  if (!r.ok) return showMessage(friendly(r), 'error');
  const dl = $('view-body'); dl.innerHTML = '';
  for (const [k, v] of Object.entries(r.body)) {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = k === 'storedOn' ? 'Stored on' : k; dd.textContent = v; dl.append(dt, dd);
  }
  $('view-dialog').showModal();
}

// ---------- add / edit ----------
function openForm(student = null) {
  state.editingId = student ? student.studentId : null;
  $('form-title').textContent = student ? `Edit Student ${student.studentId}` : 'Add Student';
  $('student-form').reset();
  $('form-errors').innerHTML = '';
  const f = $('student-form').elements;
  f.studentId.disabled = !!student; // id is not editable
  if (student) for (const k of ['studentId', 'name', 'department', 'semester', 'email', 'cgpa']) f[k].value = student[k];
  $('form-dialog').showModal();
}

function showFormErrors(list) {
  const ul = $('form-errors'); ul.innerHTML = '';
  list.forEach((m) => { const li = document.createElement('li'); li.textContent = m; ul.appendChild(li); });
}

async function submitForm(e) {
  e.preventDefault();
  if (state.busy) return; // prevent repeated submissions
  const f = $('student-form').elements;
  const payload = {
    name: f.name.value, department: f.department.value, semester: f.semester.value,
    email: f.email.value, cgpa: f.cgpa.value
  };
  const editing = state.editingId !== null;
  if (!editing) payload.studentId = f.studentId.value;

  const r = await api(editing ? '/students/' + state.editingId : '/students', {
    method: editing ? 'PUT' : 'POST', body: JSON.stringify(payload)
  });
  if (!r.ok) {
    showFormErrors(r.body?.details || [friendly(r)]); // backend validation errors shown clearly
    return;
  }
  $('form-dialog').close();
  showMessage(editing ? `Student ${state.editingId} updated.` : `Student ${payload.studentId} created.`);
  await loadStudents(); loadStats();
}

// ---------- delete ----------
function askDelete(s) {
  state.deletingId = s.studentId;
  $('confirm-text').textContent = `Delete ${s.name} (ID ${s.studentId})? This cannot be undone.`;
  $('confirm-dialog').showModal();
}

async function confirmDelete() {
  if (state.busy) return;
  const id = state.deletingId;
  const r = await api('/students/' + id, { method: 'DELETE' });
  $('confirm-dialog').close();
  if (!r.ok) return showMessage(friendly(r), 'error');
  showMessage(`Student ${id} deleted.`);
  await loadStudents(); // row removed only after success
  loadStats();
}

// ---------- wiring ----------
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
const reload = () => { state.page = 1; loadStudents(); };

$('search').addEventListener('input', debounce(reload, 300));
$('filter-dept').addEventListener('change', reload);
$('page-size').addEventListener('change', reload);
$('prev').addEventListener('click', () => { state.page--; loadStudents(); });
$('next').addEventListener('click', () => { state.page++; loadStudents(); });
$('btn-add').addEventListener('click', () => openForm());
$('student-form').addEventListener('submit', submitForm);
$('btn-cancel').addEventListener('click', () => $('form-dialog').close());
$('btn-view-close').addEventListener('click', () => $('view-dialog').close());
$('btn-confirm-no').addEventListener('click', () => $('confirm-dialog').close());
$('btn-confirm-yes').addEventListener('click', confirmDelete);

const setDept = (d) => (e) => { e.preventDefault(); $('filter-dept').value = d; reload(); $('directory').scrollIntoView({ behavior: 'smooth' }); };
document.querySelector('.nav a.active').addEventListener('click', setDept(''));
$('nav-cs').addEventListener('click', setDept('CS'));
$('nav-se').addEventListener('click', setDept('SE'));

if (!LOCAL) {
  document.querySelector('.router-title').textContent = 'Online demo';
  document.querySelector('.router-sub').textContent = 'Hosted copy of the student manager';
}

checkHealth();
setInterval(checkHealth, 10000);
loadStudents();
loadStats();
