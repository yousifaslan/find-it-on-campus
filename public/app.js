// Find It On Campus — single-page frontend (no framework). Hash-based routing: #/home, #/browse, #/item/5 ...
const $ = (sel, root = document) => root.querySelector(sel);
const view = $('#view');
const state = { user: null, token: localStorage.getItem('token'), meta: null };

// ---------- helpers ----------
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = (d) => (d ? new Date(d.length === 10 ? d + 'T00:00:00' : d.replace(' ', 'T') + (d.includes('Z') ? '' : 'Z')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const isStaff = () => ['staff', 'admin'].includes(state.user?.role);
const statusLabel = { OPEN: 'Open', MATCHED: 'Match found', CLAIM_PENDING: 'Claim pending', APPROVED: 'Approved', RETURNED: 'Returned', EXPIRED: 'Expired', CANCELLED: 'Cancelled' };

async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(state.token ? { Authorization: 'Bearer ' + state.token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/auth/login') { logoutLocal(); throw new Error('Session expired, please log in again.'); }
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function toast(msg, isError = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast' + (isError ? ' error' : '');
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 3500);
}

function formData(form) {
  const data = Object.fromEntries(new FormData(form));
  form.querySelectorAll('input[type=checkbox]').forEach((c) => (data[c.name] = c.checked));
  return data;
}

const options = (list, selected = '', placeholder) =>
  (placeholder !== undefined ? `<option value="">${esc(placeholder)}</option>` : '') +
  list.map((v) => `<option ${v === selected ? 'selected' : ''}>${esc(v)}</option>`).join('');

function itemCard(i) {
  return `<a class="card item-card" href="#/item/${i.id}">
    <div class="row"><div class="tags"><span class="tag ${i.type}">${i.type === 'lost' ? 'LOST' : 'FOUND'}</span><span class="tag">${esc(i.category)}</span></div>
    <span class="status ${i.status}">${statusLabel[i.status] || i.status}</span></div>
    <div class="title">${esc(i.title)}</div>
    <div class="meta">📍 ${esc(i.location)} · 📅 ${fmtDate(i.event_date)}</div>
  </a>`;
}

const empty = (msg) => `<div class="card empty">${msg}</div>`;

// ---------- auth ----------
function logoutLocal() {
  state.user = null;
  state.token = null;
  localStorage.removeItem('token');
  go('#/login');
}

function go(hash) {
  if (location.hash === hash) router();
  else location.hash = hash;
}

function setSession({ token, user }) {
  state.token = token;
  state.user = user;
  localStorage.setItem('token', token);
}

function renderLogin() {
  $('#topbar').hidden = true;
  view.innerHTML = `
  <div class="auth-wrap">
    <div class="hero">
      <h1>Lost something on campus?<br><span style="color:var(--primary)">Find it.</span></h1>
      <p>One place for every lost and found item at the university — reported in seconds, matched automatically, returned safely.</p>
      <ul>
        <li>Report lost or found items from your phone</li>
        <li>Smart matching by category, place, date and description</li>
        <li>Verified handover at the Security Office with a one-time code</li>
      </ul>
    </div>
    <div class="card">
      <div class="tabs"><button class="active" data-tab="login">Log in</button><button data-tab="register">Register</button></div>
      <form id="loginForm">
        <div class="field"><label>E-mail</label><input name="email" type="email" required autocomplete="username"></div>
        <div class="field"><label>Password</label><input name="password" type="password" required autocomplete="current-password"></div>
        <button style="width:100%">Log in</button>
        <div class="demo-accounts muted">Demo accounts (password <b>demo1234</b>):<br>
          <button type="button" class="ghost small" data-demo="ayse@campus.edu">Student: Ayşe</button>
          <button type="button" class="ghost small" data-demo="mehmet@campus.edu">Student: Mehmet</button>
          <button type="button" class="ghost small" data-demo="security@campus.edu">Security staff</button>
          <button type="button" class="ghost small" data-demo="admin@campus.edu">Admin</button>
        </div>
      </form>
      <form id="registerForm" hidden>
        <div class="field"><label>Full name</label><input name="name" required></div>
        <div class="field"><label>University e-mail</label><input name="email" type="email" required></div>
        <div class="field"><label>Password (min 8 characters)</label><input name="password" type="password" minlength="8" required autocomplete="new-password"></div>
        <div class="field"><label class="check"><input type="checkbox" name="kvkkConsent" required>
          I agree that my name and e-mail are processed only to return lost items, under KVKK (Law No. 6698). Data is deleted 6 months after a case closes.</label></div>
        <button style="width:100%">Create account</button>
      </form>
    </div>
  </div>`;
  view.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
    view.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('active', x === b));
    $('#loginForm').hidden = b.dataset.tab !== 'login';
    $('#registerForm').hidden = b.dataset.tab !== 'register';
  }));
  view.querySelectorAll('[data-demo]').forEach((b) => b.addEventListener('click', () => {
    $('#loginForm [name=email]').value = b.dataset.demo;
    $('#loginForm [name=password]').value = 'demo1234';
  }));
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { setSession(await api('/auth/login', { method: 'POST', body: formData(e.target) })); go('#/home'); } catch (err) { toast(err.message, true); }
  });
  $('#registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { setSession(await api('/auth/register', { method: 'POST', body: formData(e.target) })); toast('Welcome!'); go('#/home'); } catch (err) { toast(err.message, true); }
  });
}

// ---------- layout ----------
function renderChrome(route) {
  $('#topbar').hidden = false;
  $('#userName').textContent = `${state.user.name} (${state.user.role})`;
  const links = [['home', 'Home'], ['browse', 'Browse'], ['report/lost', 'Report lost'], ['report/found', 'Report found'], ['claims', 'My claims']];
  if (isStaff()) links.push(['office', 'Security Office']);
  $('#nav').innerHTML = links.map(([h, t]) => `<a href="#/${h}" class="${route === h ? 'active' : ''}">${t}</a>`).join('');
  api('/notifications').then((n) => {
    const unread = n.filter((x) => !x.is_read).length;
    $('#badge').hidden = !unread;
    $('#badge').textContent = unread;
  }).catch(() => {});
}

// ---------- pages ----------
async function renderHome() {
  const [mine, notes, allClaims] = await Promise.all([api('/items?mine=1'), api('/notifications'), api('/claims')]);
  const claims = allClaims.filter((c) => c.claimant_id === state.user.id);
  const lost = mine.filter((i) => i.type === 'lost');
  const found = mine.filter((i) => i.type === 'found');
  view.innerHTML = `
    <div class="page-head"><div><h1>Hello, ${esc(state.user.name.split(' ')[0])} 👋</h1><div class="muted">Here is what is happening with your items.</div></div></div>
    <div class="big-actions">
      <a class="lost-btn" href="#/report/lost">I lost something<span>Report it and get notified when it is found</span></a>
      <a class="found-btn" href="#/report/found">I found something<span>Help it get back to its owner</span></a>
    </div>
    <div class="grid three" style="margin-top:16px">
      <div class="card stat"><div class="num">${lost.length}</div><div class="label">Lost reports</div></div>
      <div class="card stat"><div class="num">${found.length}</div><div class="label">Found reports</div></div>
      <div class="card stat"><div class="num">${claims.length}</div><div class="label">My claims</div></div>
    </div>
    <div class="grid two" style="margin-top:16px">
      <div class="card">
        <div class="row"><h2>Notifications</h2>${notes.some((n) => !n.is_read) ? '<button class="ghost small" id="readAll">Mark all read</button>' : ''}</div>
        ${notes.length ? `<ul class="list">${notes.slice(0, 8).map((n) => `<li class="${n.is_read ? '' : 'unread'}">
          ${n.item_id ? `<a href="#/item/${n.item_id}">${esc(n.message)}</a>` : esc(n.message)}<div class="meta">${fmtDate(n.created_at)}</div></li>`).join('')}</ul>` : '<div class="empty">No notifications yet.</div>'}
      </div>
      <div class="card">
        <h2>My reports</h2>
        ${mine.length ? `<ul class="list">${mine.map((i) => `<li class="row"><a href="#/item/${i.id}"><span class="tag ${i.type}">${i.type.toUpperCase()}</span> ${esc(i.title)}</a>
          <span class="status ${i.status}">${statusLabel[i.status]}</span></li>`).join('')}</ul>` : '<div class="empty">You have not reported anything yet.</div>'}
      </div>
    </div>`;
  $('#readAll')?.addEventListener('click', async () => { await api('/notifications/read', { method: 'POST' }); router(); });
}

async function renderBrowse() {
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  const type = params.get('type') || 'found';
  view.innerHTML = `
    <div class="page-head"><div><h1>Browse items</h1><div class="muted">Found items hide their details — describe yours when you claim to prove it is yours.</div></div></div>
    <div class="tabs"><button data-type="found" class="${type === 'found' ? 'active' : ''}">Found items</button><button data-type="lost" class="${type === 'lost' ? 'active' : ''}">Lost items</button></div>
    <form class="filters" id="filters">
      <input name="q" placeholder="Search title or category…">
      <select name="category">${options(state.meta.categories, '', 'All categories')}</select>
      <select name="location">${options(state.meta.locations, '', 'All locations')}</select>
    </form>
    <div id="results" class="items"></div>`;
  view.querySelectorAll('[data-type]').forEach((b) => b.addEventListener('click', () => (location.hash = '#/browse?type=' + b.dataset.type)));
  const load = async () => {
    const f = formData($('#filters'));
    const qs = new URLSearchParams({ type, ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)) });
    const items = (await api('/items?' + qs)).filter((i) => ['OPEN', 'MATCHED', 'CLAIM_PENDING'].includes(i.status));
    $('#results').innerHTML = items.length ? items.map(itemCard).join('') : '<div class="empty" style="grid-column:1/-1">No matching items.</div>';
  };
  $('#filters').addEventListener('input', load);
  $('#filters').addEventListener('submit', (e) => e.preventDefault());
  await load();
}

function renderReport(type) {
  const lost = type === 'lost';
  view.innerHTML = `
    <div class="page-head"><div><h1>${lost ? 'Report a lost item' : 'Report a found item'}</h1>
      <div class="muted">${lost ? 'We will notify you as soon as a similar item is found.' : 'Please hand the item to the Security Office (Block A, ground floor) after reporting.'}</div></div></div>
    <form class="card" id="reportForm" style="max-width:640px">
      <div class="field"><label>Title</label><input name="title" required minlength="3" maxlength="80" placeholder="${lost ? 'e.g. Black Samsung earbuds' : 'e.g. Wireless earbuds case'}"></div>
      <div class="grid two">
        <div class="field"><label>Category</label><select name="category" required>${options(state.meta.categories, '', 'Choose…')}</select></div>
        <div class="field"><label>Where on campus?</label><select name="location" required>${options(state.meta.locations, '', 'Choose…')}</select></div>
      </div>
      <div class="grid two">
        <div class="field"><label>Date ${lost ? 'lost' : 'found'}</label><input type="date" name="event_date" value="${today()}" max="${today()}" required></div>
        <div class="field"><label>Color</label><input name="color" placeholder="e.g. Black"></div>
      </div>
      <div class="field"><label>Brand (optional)</label><input name="brand"></div>
      <div class="field"><label>Description</label><textarea name="description" required minlength="10" maxlength="1000"
        placeholder="${lost ? 'Describe marks, stickers, contents… This helps the matching.' : 'Describe the item. These details stay hidden from the public so only the real owner can describe them.'}"></textarea></div>
      ${!lost ? '<div class="notice" style="margin-bottom:14px">🔒 Description, color and brand of found items are only visible to you and the Security Office.</div>' : ''}
      <div class="actions"><button>${lost ? 'Report lost item' : 'Report found item'}</button><a class="btn ghost" href="#/home">Cancel</a></div>
    </form>`;
  $('#reportForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const { item, matchCount } = await api('/items', { method: 'POST', body: { ...formData(e.target), type } });
      toast(matchCount ? `Reported! ${matchCount} possible match${matchCount > 1 ? 'es' : ''} found.` : 'Reported! We will notify you about matches.');
      location.hash = '#/item/' + item.id;
    } catch (err) { toast(err.message, true); }
  });
}

function timeline(status) {
  const steps = ['OPEN', 'MATCHED', 'CLAIM_PENDING', 'APPROVED', 'RETURNED'];
  if (['EXPIRED', 'CANCELLED'].includes(status)) return `<div class="notice warn">This case is ${statusLabel[status].toLowerCase()}.</div>`;
  const idx = steps.indexOf(status);
  return `<div class="timeline">${steps.map((s, i) => `<div class="step ${i <= idx ? 'done' : ''}">${statusLabel[s]}</div>`).join('')}</div>`;
}

async function renderItem(id) {
  const { item, matches, claims, myClaim } = await api('/items/' + id);
  const mine = item.reporter_id === state.user.id;
  const canClaim = item.type === 'found' && !mine && !myClaim && ['OPEN', 'MATCHED'].includes(item.status);
  const myLost = canClaim ? (await api('/items?mine=1&type=lost')).filter((i) => ['OPEN', 'MATCHED'].includes(i.status)) : [];

  view.innerHTML = `
    <div class="page-head"><div>
      <div class="tags"><span class="tag ${item.type}">${item.type.toUpperCase()}</span><span class="tag">${esc(item.category)}</span></div>
      <h1 style="margin-top:6px">${esc(item.title)}</h1>
      <div class="muted">Reported by ${mine ? 'you' : esc(item.reporter_name)} · ${fmtDate(item.created_at)}</div></div>
      <span class="status ${item.status}">${statusLabel[item.status]}</span>
    </div>
    <div class="grid two">
      <div class="stack">
        <div class="card">
          <h2>Details</h2>
          <dl class="details">
            <dt>Location</dt><dd>📍 ${esc(item.location)}</dd>
            <dt>Date ${item.type}</dt><dd>${fmtDate(item.event_date)}</dd>
            <dt>Color</dt><dd>${item.details_hidden ? '🔒 hidden' : esc(item.color || '—')}</dd>
            <dt>Brand</dt><dd>${item.details_hidden ? '🔒 hidden' : esc(item.brand || '—')}</dd>
            <dt>Description</dt><dd>${esc(item.description)}</dd>
          </dl>
          ${timeline(item.status)}
          ${mine && ['OPEN', 'MATCHED'].includes(item.status) ? '<div class="actions" style="margin-top:14px"><button class="ghost small" id="cancelItem">Cancel this report</button></div>' : ''}
        </div>
        ${myClaim ? claimStatusCard(myClaim) : ''}
        ${canClaim ? `
        <form class="card" id="claimForm">
          <h2>Is this yours? Claim it</h2>
          <p class="muted small">Describe details only the owner would know (marks, contents, lock screen, stickers…). The Security Office compares your answer with the hidden details.</p>
          <div class="field"><label>Proof of ownership</label><textarea name="proofText" required minlength="15"></textarea></div>
          ${myLost.length ? `<div class="field"><label>Link to my lost report (optional)</label><select name="lostItemId"><option value="">—</option>${myLost.map((l) => `<option value="${l.id}">${esc(l.title)}</option>`).join('')}</select></div>` : ''}
          <button>Submit claim</button>
        </form>` : ''}
      </div>
      <div class="stack">
        ${matches ? `<div class="card"><h2>Possible matches</h2>
          ${matches.length ? `<ul class="list">${matches.map((m) => {
            const otherId = m.lost_item_id === item.id ? m.found_item_id : m.lost_item_id;
            const otherTitle = m.lost_item_id === item.id ? m.found_title : m.lost_title;
            return `<li class="row"><div><a href="#/item/${otherId}">${esc(otherTitle)}</a><div class="meta">${m.lost_item_id === item.id ? '📍 ' + esc(m.found_location) + ' · ' + fmtDate(m.found_date) : 'Reported lost'}</div></div>
              <div class="actions"><span class="score">${m.score}%</span>${item.type === 'lost' && mine ? `<button class="ghost small" data-dismiss="${m.id}">Not mine</button>` : ''}</div></li>`;
          }).join('')}</ul>` : '<div class="empty">No matches yet. We will notify you.</div>'}</div>` : ''}
        ${claims && claims.length ? `<div class="card"><h2>Claims on this item</h2><ul class="list">${claims.map((c) => `<li class="row"><span>${esc(c.claimant_name)} · ${fmtDate(c.created_at)}</span><span class="status ${c.status}">${c.status}</span></li>`).join('')}</ul></div>` : ''}
      </div>
    </div>`;

  $('#cancelItem')?.addEventListener('click', async () => {
    if (!confirm('Cancel this report?')) return;
    try { await api(`/items/${id}/cancel`, { method: 'POST' }); toast('Report cancelled.'); router(); } catch (err) { toast(err.message, true); }
  });
  view.querySelectorAll('[data-dismiss]').forEach((b) => b.addEventListener('click', async () => {
    try { await api(`/matches/${b.dataset.dismiss}/dismiss`, { method: 'POST' }); toast('Match dismissed.'); router(); } catch (err) { toast(err.message, true); }
  }));
  $('#claimForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await api('/claims', { method: 'POST', body: { ...formData(e.target), foundItemId: item.id } }); toast('Claim submitted! The Security Office will review it.'); router(); } catch (err) { toast(err.message, true); }
  });
}

function claimStatusCard(c) {
  if (c.status === 'approved') {
    return `<div class="card"><h2>Your claim is approved ✅</h2><p>Go to the <b>Security Office (Block A, ground floor)</b> with your student ID and show this code:</p>
      <div class="code">${esc(c.handover_code)}</div></div>`;
  }
  if (c.status === 'returned') return '<div class="card"><div class="notice ok">This item was handed over to you. 🎉</div></div>';
  return `<div class="card"><h2>Your claim</h2><span class="status ${c.status}">${c.status}</span>
    ${c.decision_reason ? `<div class="notice warn" style="margin-top:10px">${esc(c.decision_reason)}</div>` : '<p class="muted">Waiting for the Security Office to review.</p>'}</div>`;
}

async function renderClaims() {
  const claims = isStaff() ? (await api('/claims')).filter((c) => c.claimant_id === state.user.id) : await api('/claims');
  view.innerHTML = `
    <div class="page-head"><div><h1>My claims</h1><div class="muted">Items you said belong to you.</div></div></div>
    ${claims.length ? `<div class="stack">${claims.map((c) => `<div class="card"><div class="row"><a href="#/item/${c.found_item_id}"><b>${esc(c.item_title)}</b></a><span class="status ${c.status}">${c.status}</span></div>
      <div class="meta">Submitted ${fmtDate(c.created_at)}</div>
      ${c.status === 'approved' ? `<p>Show this code at the Security Office: <span class="code" style="font-size:20px">${esc(c.handover_code)}</span></p>` : ''}
      ${c.decision_reason && c.status !== 'approved' ? `<div class="notice warn" style="margin-top:8px">${esc(c.decision_reason)}</div>` : ''}</div>`).join('')}</div>`
      : empty('You have no claims. Browse <a href="#/browse">found items</a> to claim yours.')}`;
}

async function renderOffice() {
  if (!isStaff()) { location.hash = '#/home'; return; }
  const [pending, approved, stats] = await Promise.all([api('/claims?status=pending'), api('/claims?status=approved'), api('/stats')]);
  const t = stats.totals;
  const maxCat = Math.max(1, ...stats.byCategory.map((c) => c.n));
  view.innerHTML = `
    <div class="page-head"><div><h1>Security Office</h1><div class="muted">Review claims, verify ownership and hand items over.</div></div>
      ${state.user.role === 'admin' ? '<button class="ghost" id="expireBtn">Run 30-day expiry</button>' : ''}</div>
    <div class="grid four">
      <div class="card stat"><div class="num">${t.lost}</div><div class="label">Lost reports</div></div>
      <div class="card stat"><div class="num">${t.found}</div><div class="label">Found reports</div></div>
      <div class="card stat"><div class="num">${t.pendingClaims}</div><div class="label">Claims to review</div></div>
      <div class="card stat"><div class="num">${t.returnRate}%</div><div class="label">Found items returned</div></div>
    </div>
    <div class="grid two" style="margin-top:16px">
      <div class="stack">
        <div class="card"><h2>Claims to review (${pending.length})</h2>
        ${pending.length ? pending.map((c) => `
          <form class="decide" data-id="${c.id}" style="border-top:1px solid var(--line);padding-top:12px;margin-top:12px">
            <div class="row"><a href="#/item/${c.found_item_id}"><b>${esc(c.item_title)}</b></a>${state.meta.highValueCategories.includes(c.item_category) ? '<span class="tag lost">HIGH VALUE</span>' : ''}</div>
            <div class="meta">Claimant: ${esc(c.claimant_name)}</div>
            <div class="grid two" style="margin:10px 0">
              <div><label>Hidden details</label><div class="small">${esc(c.item_description)}<br>Color: ${esc(c.item_color || '—')} · Brand: ${esc(c.item_brand || '—')}</div></div>
              <div><label>Claimant's proof</label><div class="small">${esc(c.proof_text)}</div></div>
            </div>
            ${c.decision_reason ? `<div class="notice warn small" style="margin-bottom:8px">${esc(c.decision_reason)}</div>` : ''}
            <label class="check"><input type="checkbox" name="idChecked" ${c.id_checked ? 'checked' : ''}> Student ID checked</label>
            <label class="check"><input type="checkbox" name="proofMatches" ${c.proof_matches ? 'checked' : ''}> Proof matches hidden details</label>
            <button class="small" style="margin-top:8px">Apply decision rules</button>
          </form>`).join('') : '<div class="empty">No claims waiting. 🎉</div>'}
        </div>
      </div>
      <div class="stack">
        <div class="card"><h2>Ready for handover (${approved.length})</h2>
        ${approved.length ? approved.map((c) => `
          <form class="handover row" data-id="${c.id}" style="border-top:1px solid var(--line);padding-top:12px;margin-top:12px">
            <div><b>${esc(c.item_title)}</b><div class="meta">Owner: ${esc(c.claimant_name)}</div></div>
            <div class="actions"><input name="code" placeholder="6-digit code" maxlength="6" style="width:120px" required><button class="success small">Hand over</button></div>
          </form>`).join('') : '<div class="empty">Nothing to hand over.</div>'}
        </div>
        <div class="card"><h2>Items by category</h2>
          ${stats.byCategory.map((c) => `<div class="bar"><span>${esc(c.category)}</span><div class="track"><div class="fill" style="width:${(c.n / maxCat) * 100}%"></div></div><b>${c.n}</b></div>`).join('')}
        </div>
      </div>
    </div>`;

  view.querySelectorAll('form.decide').forEach((f) => f.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const { decision } = await api(`/claims/${f.dataset.id}/decide`, { method: 'POST', body: formData(f) });
      toast(`${decision.rule} → ${decision.action}: ${decision.reason}`, decision.action === 'REJECT');
      router();
    } catch (err) { toast(err.message, true); }
  }));
  view.querySelectorAll('form.handover').forEach((f) => f.addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await api(`/claims/${f.dataset.id}/handover`, { method: 'POST', body: formData(f) }); toast('Item handed over. Case closed ✅'); router(); } catch (err) { toast(err.message, true); }
  }));
  $('#expireBtn')?.addEventListener('click', async () => {
    try { const r = await api('/admin/expire', { method: 'POST' }); toast(`${r.expired} item(s) older than 30 days marked as expired.`); router(); } catch (err) { toast(err.message, true); }
  });
}

// ---------- router ----------
async function router() {
  const hash = location.hash.replace(/^#\//, '') || 'home';
  const [path] = hash.split('?');
  if (!state.meta) state.meta = await api('/meta');
  if (!state.token) return renderLogin();
  if (!state.user) {
    try { state.user = await api('/me'); } catch { return renderLogin(); }
  }
  if (path === 'login') { location.hash = '#/home'; return; }
  renderChrome(path.startsWith('item/') ? '' : path);
  try {
    if (path === 'home') await renderHome();
    else if (path === 'browse') await renderBrowse();
    else if (path === 'report/lost') renderReport('lost');
    else if (path === 'report/found') renderReport('found');
    else if (path.startsWith('item/')) await renderItem(Number(path.split('/')[1]));
    else if (path === 'claims') await renderClaims();
    else if (path === 'office') await renderOffice();
    else view.innerHTML = empty('Page not found. <a href="#/home">Go home</a>');
  } catch (err) {
    if (!state.token) return renderLogin();
    view.innerHTML = empty(esc(err.message));
  }
  window.scrollTo(0, 0);
}

$('#logoutBtn').addEventListener('click', async () => { try { await api('/auth/logout', { method: 'POST' }); } catch {} logoutLocal(); });
window.addEventListener('hashchange', router);
router();
