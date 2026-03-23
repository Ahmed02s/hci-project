// ═══════════════════════════════════════════════
//  shared.js — EduPulse shared utilities
//  Loaded on every page
// ═══════════════════════════════════════════════

// ── Password hash ──
function hashPass(p){let h=0;for(let i=0;i<p.length;i++)h=Math.imul(31,h)+p.charCodeAt(i)|0;return'h'+Math.abs(h).toString(36)+p.length.toString(36)+p.charCodeAt(0).toString(36);}

// ── Shuffle ──
function shuffle(a){const r=[...a];for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]];}return r;}

// ── Access code generator ──
function genCode(){return Math.random().toString(36).slice(2,8).toUpperCase();}

// ═══════════════════════════════════════════════
//  STORAGE
// ═══════════════════════════════════════════════
function getUsers()   { return JSON.parse(localStorage.getItem('epUsers'))    || []; }
function getQuizzes() { return JSON.parse(localStorage.getItem('epQuizzes'))  || []; }
function getResults() { return JSON.parse(localStorage.getItem('epResults'))  || []; }
function getFeedback(){ return JSON.parse(localStorage.getItem('epFeedback')) || []; }
function getSession() { return JSON.parse(localStorage.getItem('epSession'))  || null; }

function saveUsers(d)   { localStorage.setItem('epUsers',    JSON.stringify(d)); }
function saveQuizzes(d) { localStorage.setItem('epQuizzes',  JSON.stringify(d)); }
function saveResults(d) { localStorage.setItem('epResults',  JSON.stringify(d)); }
function saveFeedback(d){ localStorage.setItem('epFeedback', JSON.stringify(d)); }
function saveSession(u) { localStorage.setItem('epSession',  JSON.stringify(u)); }
function clearSession() { localStorage.removeItem('epSession'); }

// ── Seed admin on first run ──
function seedAdmin() {
  let users = getUsers();
  let migrated = false;
  users.forEach(u => { if (!u.pass.startsWith('h')) { u.pass = hashPass(u.pass); migrated = true; } });
  if (migrated) saveUsers(users);
  if (!users.find(u => u.role === 'admin')) {
    users.push({ name:'Super Admin', email:'admin@gmail.com', pass:hashPass('admin123'), role:'admin' });
    saveUsers(users);
  }
}

// ── Logout ──
function handleLogout() { clearSession(); window.location.href = 'index.html'; }

// ── Route guard: redirect if not logged in or wrong role ──
function requireAuth(role) {
  const user = getSession();
  if (!user) { window.location.href = 'index.html'; return null; }
  if (role && user.role !== role) { window.location.href = 'index.html'; return null; }
  // Refresh from live users array
  const live = getUsers().find(u => u.email === user.email);
  return live || user;
}

// ═══════════════════════════════════════════════
//  DARK MODE
// ═══════════════════════════════════════════════
function initDark() {
  const s = localStorage.getItem('epTheme');
  const p = window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (s === 'dark' || (!s && p)) document.documentElement.setAttribute('data-theme', 'dark');
}
function isDark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }
function createDarkToggle() {
  if (document.getElementById('dark-toggle-btn')) return;
  const b = document.createElement('button');
  b.id = 'dark-toggle-btn'; b.className = 'dark-toggle no-print'; b.title = 'Toggle dark mode';
  b.innerHTML = isDark() ? '☀️' : '🌙';
  b.onclick = () => {
    const d = !isDark();
    d ? document.documentElement.setAttribute('data-theme','dark') : document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('epTheme', d ? 'dark' : 'light');
    b.innerHTML = d ? '☀️' : '🌙';
  };
  document.body.appendChild(b);
}

// ═══════════════════════════════════════════════
//  FLOATING LOGOUT
// ═══════════════════════════════════════════════
function createFloatingLogout() {
  if (document.getElementById('float-logout')) { document.getElementById('float-logout').style.display=''; return; }
  const b = document.createElement('button');
  b.id = 'float-logout'; b.className = 'no-print'; b.innerHTML = '⏻ Logout'; b.title = 'Logout';
  b.onclick = handleLogout;
  document.body.appendChild(b);
  document.getElementById('float-logout').style.display = 'block';
}
function hideFloatingLogout() { const f=document.getElementById('float-logout'); if(f) f.style.display='none'; }
function showFloatingLogout() { const f=document.getElementById('float-logout'); if(f) f.style.display='block'; }

// ═══════════════════════════════════════════════
//  TOAST
// ═══════════════════════════════════════════════
function initToasts() {
  if (!document.getElementById('toasts')) {
    const c = document.createElement('div'); c.id='toasts'; c.className='toast-container no-print';
    document.body.appendChild(c);
  }
}
function toast(msg, type='info', dur=3500) {
  initToasts();
  const icons = { success:'✓', error:'✕', info:'ℹ', warn:'⚠' };
  const t = document.createElement('div'); t.className=`toast ${type}`;
  t.innerHTML = `<span>${icons[type]||'ℹ'}</span><span>${msg}</span>`;
  document.getElementById('toasts').appendChild(t);
  setTimeout(()=>{ t.style.opacity='0'; t.style.transform='translateX(20px)'; t.style.transition='.3s'; setTimeout(()=>t.remove(),300); }, dur);
}

// ═══════════════════════════════════════════════
//  MODAL
// ═══════════════════════════════════════════════
function showModal({ title, desc='', inputs=[], confirmText='Confirm', confirmClass='primary', onConfirm, wide=false }) {
  removeModal();
  const ov = document.createElement('div'); ov.className='modal-overlay no-print'; ov.id='modal-ov';
  ov.innerHTML = `<div class="modal-box" style="${wide?'max-width:560px':''}">
    <h3>${title}</h3>${desc?`<p class="mdesc">${desc}</p>`:''}
    ${inputs.map((inp,i)=>`<div class="modal-input">
      ${inp.label?`<label>${inp.label}</label>`:''}
      ${inp.type==='select'
        ?`<select id="mi-${i}">${(inp.options||[]).map(o=>`<option value="${o.v}">${o.l}</option>`).join('')}</select>`
        :inp.type==='textarea'
        ?`<textarea id="mi-${i}" placeholder="${inp.ph||''}" style="min-height:60px">${inp.val||''}</textarea>`
        :`<input id="mi-${i}" type="${inp.type||'text'}" placeholder="${inp.ph||''}" value="${inp.val||''}">`}
    </div>`).join('')}
    <div class="modal-actions">
      <button class="btn secondary" style="padding:9px 16px;font-size:.8rem" onclick="removeModal()">Cancel</button>
      <button class="btn ${confirmClass}" style="padding:9px 16px;font-size:.8rem" id="mc-btn">${confirmText}</button>
    </div>
  </div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click', e => { if(e.target===ov) removeModal(); });
  document.getElementById('mc-btn').onclick = () => {
    const vals = inputs.map((_,i) => { const el=document.getElementById(`mi-${i}`); return el?el.value.trim():''; });
    onConfirm(vals);
  };
  if (inputs.length) setTimeout(()=>{ const f=document.getElementById('mi-0'); if(f) f.focus(); }, 50);
}
function removeModal() { document.getElementById('modal-ov')?.remove(); }

// ═══════════════════════════════════════════════
//  FILE HELPERS
// ═══════════════════════════════════════════════
function readFile(f) { return new Promise(r=>{const rd=new FileReader();rd.readAsDataURL(f);rd.onload=()=>r(rd.result);}); }
async function processImg(f) {
  return new Promise(res=>{
    const rd=new FileReader();rd.readAsDataURL(f);
    rd.onload=e=>{
      const img=new Image();img.src=e.target.result;
      img.onload=()=>{
        const c=document.createElement('canvas');c.width=600;c.height=Math.round((img.height/img.width)*600);
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.72));
      };
    };
  });
}
function triggerFile(inputId, lblId) {
  document.getElementById(inputId).click();
  document.getElementById(inputId).onchange = e => {
    const name = e.target.files[0]?.name || '';
    document.getElementById(lblId).textContent = name.length>24 ? name.substring(0,24)+'…' : name || (inputId.includes('img')?'📷 Add Image':'📄 Add PDF');
  };
}

// ── Init shared on every page ──
(function() {
  seedAdmin();
  initDark();
  document.addEventListener('DOMContentLoaded', () => { createDarkToggle(); initToasts(); });
})();
