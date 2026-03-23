// ═══════════════════════════════════════════════
//  student.js — Student dashboard page logic
// ═══════════════════════════════════════════════

const MOODS = {
  calm:    { label:'Feeling calm & ready',        tip:'Great state for assessment!' },
  focus:   { label:'In focus mode',               tip:'Channel that energy! 💡' },
  anxious: { label:'A little anxious',            tip:'Take a breath — you are prepared.' },
  stressed:{ label:'Feeling stressed',             tip:'One question at a time. You can do this.' },
};

const PRE_EXAM_TIPS = [
  'Tip: Read each question fully before answering.',
  'Tip: Flag questions you\'re unsure about and revisit them.',
  'Tip: Your first instinct is usually right.',
  'Tip: Eliminate obviously wrong answers first.',
  'Tip: Manage your time — don\'t dwell too long on one question.',
];

let currentUser = null;
let selectedRating = 0;

window.onload = () => {
  currentUser = requireAuth('student');
  if (!currentUser) return;
  createFloatingLogout();
  renderDashboard();
};

function renderDashboard() {
  const first = currentUser.name.split(' ')[0];
  document.getElementById('s-welcome').innerHTML = `Hello, <span style="color:var(--amber-2)">${first}</span> 👋`;

  const myRes = getResults().filter(r => r.student === currentUser.name);
  const avg = myRes.length ? Math.round(myRes.reduce((s,r)=>s+r.score,0)/myRes.length) : null;

  document.getElementById('s-stat-avail').textContent = getQuizzes().length;
  document.getElementById('s-stat-taken').textContent = myRes.length;
  document.getElementById('s-stat-avg').textContent   = avg !== null ? `${avg}%` : '—';

  // Streak
  const streak = currentUser.streak || 0;
  document.getElementById('student-streak').innerHTML = streak > 0
    ? `<div class="streak-counter">🔥 ${streak}-day streak! Keep coming back daily to maintain it.</div>` : '';

  renderAchievements(myRes);
  renderHistory(myRes);
  renderLeaderboard();
  renderQuizList();
}

// ── Mood ──
function setMood(mood) {
  document.querySelectorAll('.mood-dot').forEach(d => d.classList.toggle('active', d.dataset.mood === mood));
  const info = MOODS[mood] || MOODS.calm;
  document.getElementById('mood-label').textContent = info.label;
  document.getElementById('mood-tip').textContent   = info.tip;
}

// ── Achievements ──
function renderAchievements(myRes) {
  const has1       = myRes.length >= 1;
  const hasPerfect = myRes.some(r => r.score === 100);
  const hasStreak  = (currentUser.streak || 0) >= 3;
  const hasFast    = myRes.some(r => r.timeTaken && r.timeTaken < r.total * 20);
  document.getElementById('achievements-row').innerHTML = `
    <div class="achievement-badge badge-first   ${has1?'':'locked'}"    title="Complete your first quiz">🎓 First Quiz</div>
    <div class="achievement-badge badge-perfect ${hasPerfect?'':'locked'}" title="Score 100%">💎 Perfect Score</div>
    <div class="achievement-badge badge-streak  ${hasStreak?'':'locked'}" title="3-day login streak">🔥 On Fire</div>
    <div class="achievement-badge badge-fast    ${hasFast?'':'locked'}"   title="Finish a quiz fast">⚡ Speed Run</div>`;
}

// ── History ──
function renderHistory(myRes) {
  const hist = document.getElementById('s-history');
  if (!myRes.length) {
    hist.innerHTML = '<p style="text-align:center;color:var(--text-3);padding:20px;font-size:.82rem">No quiz history yet. Take your first quiz!</p>';
    return;
  }
  hist.innerHTML = '';
  [...myRes].reverse().forEach(r => {
    const cl = r.score>=70?'var(--emerald)':r.score>=50?'var(--amber)':'var(--rose)';
    hist.innerHTML += `<div class="history-item">
      <div class="history-score" style="background:${cl}">${r.score}%</div>
      <div class="history-info">
        <div class="hname">${r.quiz}</div>
        <div class="hmeta">${r.date} · ${r.correct??'?'}/${r.total??'?'} correct</div>
      </div>
      ${r.reviewData ? `<button class="btn-sm info" onclick='goReview(${JSON.stringify(r)})'>Review</button>` : ''}
    </div>`;
  });
}

// ── Leaderboard ──
function renderLeaderboard() {
  const lb = document.getElementById('leaderboard-list');
  const byS = {};
  getResults().forEach(r => {
    if (!byS[r.student]) byS[r.student] = { scores:[], name:r.student };
    byS[r.student].scores.push(r.score);
  });
  const ranked = Object.values(byS)
    .map(s=>({ name:s.name, avg:Math.round(s.scores.reduce((a,b)=>a+b,0)/s.scores.length) }))
    .sort((a,b)=>b.avg-a.avg).slice(0,5);
  if (!ranked.length) {
    lb.innerHTML = '<p style="text-align:center;color:var(--text-3);padding:16px;font-size:.78rem">No data yet. Be the first!</p>';
    return;
  }
  const max = ranked[0].avg;
  lb.innerHTML = '';
  ranked.forEach((s,i) => {
    const rankCl = i===0?'gold':i===1?'silver':i===2?'bronze':'other';
    const isMe   = s.name === currentUser.name;
    lb.innerHTML += `<div class="leaderboard-item" style="${isMe?'background:var(--teal-light);border-radius:7px':''}">
      <div class="lb-rank ${rankCl}">${i+1}</div>
      <div class="lb-name">${s.name}${isMe?' <span style="font-size:.65rem;color:var(--teal)">(you)</span>':''}</div>
      <div class="lb-bar-wrap"><div class="lb-bar" style="width:${Math.round((s.avg/max)*100)}%"></div></div>
      <div class="lb-score">${s.avg}%</div>
    </div>`;
  });
}

// ── Quiz list ──
function renderQuizList() {
  const container = document.getElementById('quiz-list');
  const now = new Date();
  const avail = getQuizzes().filter(q => {
    if (q.open  && new Date(q.open)  > now) return false;
    if (q.close && new Date(q.close) < now) return false;
    return true;
  });
  if (!avail.length) {
    container.innerHTML = '<div class="empty-state"><div class="icon">📋</div><p>No assessments available right now.<br>Check back soon!</p></div>';
    return;
  }
  container.innerHTML = '';
  avail.forEach(q => {
    const attempt = getResults().find(r => r.student===currentUser.name && r.quiz===q.title && r.lecturer===q.lecturer);
    const diff = q.difficulty || 'medium';
    const pips = ['','',''].map((_,i) =>
      `<div class="diff-pip ${i<(diff==='easy'?1:diff==='medium'?2:3)?`on ${diff}`:''}"></div>`).join('');
    let badge = '';
    if (attempt) {
      const cl = attempt.score>=70?'pass':attempt.score>=50?'mid':'fail';
      badge = `<div class="score-badge ${cl}">${attempt.score>=70?'🏆':attempt.score>=50?'⚡':'📌'} ${attempt.score}%</div>`;
    }
    const schedBadge = q.close
      ? `<span class="tag amber" style="font-size:.6rem">Closes ${new Date(q.close).toLocaleDateString()}</span>` : '';
    container.innerHTML += `<div class="quiz-card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:5px">
        <h3>${q.title}</h3>
        <span class="tag ${attempt?'green':'teal'}">${attempt?'Done':'New'}</span>
      </div>
      <p class="meta">By ${q.lecturer} · ${q.questions.length}q · ${q.pace}s/q ${schedBadge}</p>
      <div class="difficulty-bar">
        <span class="diff-label">Difficulty</span>
        <div class="diff-pips">${pips}</div>
        <span style="font-size:.65rem;color:var(--text-3);text-transform:capitalize">${diff}</span>
      </div>
      ${badge}
      ${attempt
        ? `<div style="display:flex;gap:8px">
             <button class="btn secondary full-width" disabled style="flex:2;font-size:.8rem">✓ Completed ${attempt.date}</button>
             ${attempt.reviewData?`<button class="btn ghost" onclick='goReview(${JSON.stringify(attempt)})' style="flex:1;font-size:.8rem">Review</button>`:''}
           </div>`
        : `<button onclick="promptAccess('${q.title}','${q.lecturer}')" class="btn primary full-width">Start Assessment →</button>`}
    </div>`;
  });
}

// ── Access code ──
function promptAccess(title, lecturer) {
  const q = getQuizzes().find(x => x.title===title && x.lecturer===lecturer);
  if (!q) return toast('Quiz not found.', 'error');
  if (q.code) {
    showModal({
      title: '🔒 Access Code Required',
      desc:  `Enter the access code from your lecturer to unlock "${q.title}".`,
      inputs: [{ label:'Access Code', ph:'XXXXXX' }],
      confirmText: 'Unlock',
      onConfirm: ([code]) => {
        if (code.trim().toUpperCase() !== q.code.toUpperCase()) return toast('Incorrect code.', 'error');
        removeModal();
        goExam(title, lecturer);
      }
    });
  } else {
    goExam(title, lecturer);
  }
}

// ── Navigate to exam (pass quiz info via sessionStorage) ──
function goExam(title, lecturer) {
  sessionStorage.setItem('epActiveExam', JSON.stringify({ title, lecturer }));
  window.location.href = 'exam.html';
}

// ── Navigate to review ──
function goReview(entry) {
  sessionStorage.setItem('epReviewEntry', JSON.stringify(entry));
  window.location.href = 'review.html';
}

// ── Usability feedback ──
function setRating(n) {
  selectedRating = n;
  document.querySelectorAll('.star').forEach((s,i) => s.classList.toggle('active', i < n));
}
function submitFeedback() {
  const comment = document.getElementById('feedback-comment').value.trim();
  if (!selectedRating) return toast('Please select a star rating.', 'warn');
  const fb = getFeedback();
  fb.push({ user:currentUser.name, rating:selectedRating, comment, date:new Date().toLocaleDateString() });
  saveFeedback(fb);
  const sent = document.getElementById('feedback-sent');
  sent.style.display = 'block'; sent.textContent = '✓ Thank you for your feedback!';
  document.querySelectorAll('.star').forEach(s => s.classList.remove('active'));
  document.getElementById('feedback-comment').value = '';
  selectedRating = 0;
  toast('Feedback submitted. Thank you!', 'success');
}
