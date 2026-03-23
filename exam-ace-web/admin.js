// ═══════════════════════════════════════
//  admin.js — Admin panel page logic
// ═══════════════════════════════════════

let currentUser = null;

window.onload = () => {
  currentUser = requireAuth('admin');
  if (!currentUser) return;
  createFloatingLogout();
  renderAdmin();
};

function renderAdmin() {
  const users    = getUsers();
  const quizzes  = getQuizzes();
  const results  = getResults();
  const feedback = getFeedback();

  document.getElementById('a-stat-u').textContent = users.filter(u=>u.role!=='admin').length;
  document.getElementById('a-stat-q').textContent = quizzes.length;
  document.getElementById('a-stat-r').textContent = results.length;
  document.getElementById('a-stat-f').textContent = feedback.length;

  // User list
  const list   = document.getElementById('user-list'); list.innerHTML = '';
  const colors = ['#0d7377','#f59e0b','#10b981','#7c3aed','#f43f5e','#0891b2'];
  users.filter(u => u.role !== 'admin').forEach((u, i) => {
    list.innerHTML += `<div class="user-item">
      <div class="u-avatar" style="background:${colors[i%colors.length]}">${u.name.charAt(0).toUpperCase()}</div>
      <div class="u-info"><div class="name">${u.name}</div><div class="email">${u.email}</div></div>
      <span class="role-pill ${u.role}">${u.role}</span>
      <button onclick="delUser('${u.email}')" class="btn-sm danger">Del</button>
    </div>`;
  });
  if (!users.filter(u=>u.role!=='admin').length)
    list.innerHTML = '<p style="text-align:center;padding:18px;color:var(--text-3);font-size:.82rem">No users registered yet.</p>';

  // Feedback
  const fb = document.getElementById('admin-feedback');
  if (!feedback.length) { fb.innerHTML='<p style="font-size:.78rem;color:var(--text-3)">No feedback submitted yet.</p>'; }
  else {
    const avg = (feedback.reduce((s,f)=>s+f.rating,0)/feedback.length).toFixed(1);
    fb.innerHTML = `<div style="font-size:1.6rem;font-weight:500;font-family:'DM Mono',monospace;color:var(--teal);margin-bottom:8px">${avg} <span style="color:var(--amber)">${'★'.repeat(Math.round(avg))}</span><span style="font-size:.9rem;color:var(--text-3)"> / 5 (${feedback.length} responses)</span></div>`;
    feedback.forEach(f => {
      fb.innerHTML += `<div style="border-top:1px solid var(--border);padding:8px 0">
        <div style="font-size:.72rem;color:var(--text-3)">${f.user} · ${'★'.repeat(f.rating)} · ${f.date}</div>
        ${f.comment?`<div style="font-size:.8rem;margin-top:2px">"${f.comment}"</div>`:''}
      </div>`;
    });
  }
}

function delUser(email) {
  const all = getUsers();
  const u   = all.find(x => x.email === email);
  if (!u) return;
  showModal({
    title:'Delete User?', desc:`Delete ${u.name} (${u.email})? This cannot be undone.`,
    confirmText:'Delete', confirmClass:'danger',
    onConfirm:()=>{
      const filtered = getUsers().filter(x => x.email !== email);
      saveUsers(filtered); removeModal(); renderAdmin(); toast('User deleted.','success');
    }
  });
}

function wipeSystem() {
  showModal({
    title:'⚠ Factory Reset',
    desc:'Permanently erase ALL data: users, quizzes, results, and feedback. The default admin will be recreated.',
    confirmText:'RESET EVERYTHING', confirmClass:'danger',
    onConfirm:()=>{ localStorage.clear(); location.reload(); }
  });
}
