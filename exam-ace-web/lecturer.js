// ═══════════════════════════════════════════════
//  lecturer.js — Lecturer portal page logic
// ═══════════════════════════════════════════════

let currentUser = null;

window.onload = () => {
  currentUser = requireAuth('lecturer');
  if (!currentUser) return;
  createFloatingLogout();
  renderLecturer();
};

function renderLecturer() {
  const myRes  = getResults().filter(r => r.lecturer === currentUser.name);
  const myQuiz = getQuizzes().filter(q => q.lecturer === currentUser.name);
  const avg    = myRes.length ? Math.round(myRes.reduce((s,r)=>s+r.score,0)/myRes.length) : 0;

  document.getElementById('l-stat-q').textContent   = myQuiz.length;
  document.getElementById('l-stat-s').textContent   = new Set(myRes.map(r=>r.student)).size;
  document.getElementById('l-stat-a').textContent   = myRes.length;
  document.getElementById('l-stat-avg').textContent = myRes.length ? `${avg}%` : '—';

  // Results table
  const body = document.getElementById('results-body'); body.innerHTML = '';
  myRes.forEach(r => {
    const gi = getResults().findIndex(x => x === r);
    const cl = r.score>=70?'pass':r.score>=50?'mid':'fail';
    body.innerHTML += `<tr>
      <td><strong>${r.student}</strong></td>
      <td>${r.quiz}</td>
      <td><span class="score-badge ${cl}" style="display:inline-flex">${r.score}%</span></td>
      <td>${r.date}</td>
      <td style="display:flex;gap:5px">
        <button onclick="resetAttempt('${r.student}','${r.quiz}','${r.date}')" class="btn-sm danger">↺ Reset</button>
        ${r.reviewData ? `<button onclick='viewReview(${JSON.stringify(r)})' class="btn-sm info">Review</button>` : ''}
      </td>
    </tr>`;
  });
  if (!myRes.length) body.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-3)">No results yet.</td></tr>`;

  // Quiz select
  const sel = document.getElementById('manage-quiz-sel');
  sel.innerHTML = '<option value="">— Select Quiz —</option>';
  myQuiz.forEach(q => sel.innerHTML += `<option value="${q.title}">${q.title} (${q.questions.length}q)</option>`);

  renderFeedbackSummary();
}

// ── Review (open in new tab / navigate) ──
function viewReview(entry) {
  sessionStorage.setItem('epReviewEntry', JSON.stringify(entry));
  window.open('review.html', '_blank');
}

// ── Question bank ──
function renderQuestionBank() {
  const title = document.getElementById('manage-quiz-sel').value;
  const disp  = document.getElementById('q-bank-disp'); disp.innerHTML = '';
  if (!title) return;
  const qz = getQuizzes().find(q => q.title===title && q.lecturer===currentUser.name);
  if (!qz?.questions?.length) {
    disp.innerHTML = '<p style="text-align:center;color:var(--text-3);padding:16px;font-size:.82rem">No questions yet.</p>'; return;
  }
  // Access code display
  const cd = document.getElementById('quiz-code-display');
  cd.innerHTML = qz.code
    ? `<div style="margin-bottom:12px"><label style="font-size:.68rem;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:var(--text-3);display:block;margin-bottom:6px">Access Code</label>
       <span class="access-code" onclick="copyCode('${qz.code}')" title="Click to copy">${qz.code} <span style="font-size:.7rem;opacity:.5">📋</span></span>
       <button onclick="removeCode('${title}')" class="btn-sm danger" style="margin-left:8px">Remove</button></div>`
    : `<button onclick="setCode('${title}')" class="btn secondary" style="width:100%;margin-bottom:12px;font-size:.8rem">🔒 Generate Access Code</button>`;

  qz.questions.forEach((q, i) => {
    disp.innerHTML += `<div class="q-bank-item">
      <span class="qi">${String(i+1).padStart(2,'0')}</span>
      <span class="qt">${q.q.substring(0,52)}${q.q.length>52?'…':''}</span>
      <div class="q-bank-actions">
        <button onclick="editQuestion('${title}',${i})" class="btn-sm info">Edit</button>
        <button onclick="delQuestion('${title}',${i})" class="btn-sm danger">Del</button>
      </div>
    </div>`;
  });
}

function loadSchedule() {
  const title = document.getElementById('manage-quiz-sel').value; if (!title) return;
  const qz = getQuizzes().find(q => q.title===title && q.lecturer===currentUser.name); if (!qz) return;
  const toLocal = dt => dt ? new Date(dt).toISOString().slice(0,16) : '';
  document.getElementById('sched-open').value  = toLocal(qz.open);
  document.getElementById('sched-close').value = toLocal(qz.close);
}

function copyCode(code) {
  navigator.clipboard.writeText(code).then(()=>toast(`Code ${code} copied!`,'success')).catch(()=>toast(code,'info',6000));
}
function setCode(title) {
  const all = getQuizzes();
  const qz  = all.find(q => q.title===title && q.lecturer===currentUser.name); if (!qz) return;
  qz.code   = genCode(); saveQuizzes(all); renderQuestionBank(); toast(`Access code set: ${qz.code}`,'success',5000);
}
function removeCode(title) {
  const all = getQuizzes();
  const qz  = all.find(q => q.title===title && q.lecturer===currentUser.name); if (!qz) return;
  delete qz.code; saveQuizzes(all); renderQuestionBank(); toast('Access code removed.','info');
}

// ── Edit question ──
function editQuestion(title, idx) {
  const all = getQuizzes();
  const qz  = all.find(q => q.title===title && q.lecturer===currentUser.name); if (!qz) return;
  const q   = qz.questions[idx];
  showModal({
    title:`✏️ Edit Question ${idx+1}`, desc:'Update question details.', wide:true,
    inputs:[
      {label:'Question Text',type:'textarea',ph:'Question…',val:q.q},
      {label:'Option A',ph:'A',val:q.options[0]},
      {label:'Option B',ph:'B',val:q.options[1]},
      {label:'Option C',ph:'C',val:q.options[2]},
      {label:'Option D',ph:'D',val:q.options[3]},
      {label:'Correct Answer',type:'select',options:[{v:'A',l:'A'},{v:'B',l:'B'},{v:'C',l:'C'},{v:'D',l:'D'}]},
      {label:'Explanation (optional)',type:'textarea',ph:'Why is this correct?',val:q.explanation||''}
    ],
    confirmText:'Save Changes',
    onConfirm:([qText,a,b,c,d,correct,explanation])=>{
      if (!qText||!a||!b||!c||!d) return toast('Fill all required fields.','warn');
      qz.questions[idx]={...q,q:qText,options:[a,b,c,d],a:correct,explanation:explanation||null};
      saveQuizzes(all); removeModal(); renderQuestionBank(); toast('Question updated!','success');
    }
  });
  setTimeout(()=>{ const s=document.getElementById('mi-5'); if(s) s.value=q.a; },60);
}

function delQuestion(title, idx) {
  showModal({
    title:'Delete Question?', desc:'Permanently remove this question.',
    confirmText:'Delete', confirmClass:'danger',
    onConfirm:()=>{
      const all=getQuizzes();
      const qz=all.find(q=>q.title===title&&q.lecturer===currentUser.name); if(!qz) return;
      qz.questions.splice(idx,1); saveQuizzes(all); removeModal(); renderQuestionBank(); toast('Question deleted.','success');
    }
  });
}

// ── Results management ──
function resetAttempt(student, quiz, date) {
  showModal({
    title:'Reset Attempt?', desc:`Delete ${student}'s result for "${quiz}"? They can retake.`,
    confirmText:'Reset', confirmClass:'danger',
    onConfirm:()=>{
      const all = getResults();
      const idx = all.findIndex(r=>r.student===student&&r.quiz===quiz&&r.date===date&&r.lecturer===currentUser.name);
      if (idx===-1) return toast('Result not found.','error');
      all.splice(idx,1); saveResults(all); removeModal(); renderLecturer(); toast('Attempt reset.','success');
    }
  });
}
function clearQuizResults() {
  const title = document.getElementById('manage-quiz-sel').value;
  showModal({
    title:'Clear Quiz Results', desc:title?`Delete ALL results for "${title}"?`:'Enter quiz title to clear.',
    inputs:title?[]:[{label:'Quiz Title',ph:'Exact title'}], confirmText:'Clear All', confirmClass:'danger',
    onConfirm:([inp])=>{
      const t=title||inp; if(!t) return toast('No quiz specified.','warn');
      const before=getResults().length;
      const filtered=getResults().filter(r=>!(r.quiz===t&&r.lecturer===currentUser.name));
      saveResults(filtered); removeModal(); renderLecturer(); toast(`Cleared ${before-filtered.length} result(s).`,'success');
    }
  });
}
function downloadResultsCSV() {
  const myRes = getResults().filter(r => r.lecturer===currentUser.name);
  if (!myRes.length) return toast('No results to export.','warn');
  let csv='Student,Quiz,Score,Correct,Total,Time (s),Date\n';
  myRes.forEach(r=>csv+=`"${r.student}","${r.quiz}",${r.score}%,${r.correct||''},${r.total||''},${r.timeTaken||''},"${r.date}"\n`);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  a.download=`results_${Date.now()}.csv`; a.click(); toast('CSV exported!','success');
}

// ── Schedule ──
function saveSchedule() {
  const title = document.getElementById('manage-quiz-sel').value;
  if (!title) return toast('Select a quiz first.','warn');
  const all=getQuizzes(); const qz=all.find(q=>q.title===title&&q.lecturer===currentUser.name); if(!qz) return;
  const open=document.getElementById('sched-open').value;
  const close=document.getElementById('sched-close').value;
  if (open&&close&&new Date(open)>=new Date(close)) return toast('Open date must be before close date.','warn');
  qz.open=open||null; qz.close=close||null; saveQuizzes(all); toast('Schedule saved!','success');
}

// ── Add question ──
async function addQuestion() {
  const title   = document.getElementById('q-title').value.trim();
  const pace    = parseInt(document.getElementById('q-pace').value)||60;
  const diff    = document.getElementById('q-diff').value;
  const qText   = document.getElementById('q-text').value.trim();
  const optA    = document.getElementById('q-a').value.trim();
  const optB    = document.getElementById('q-b').value.trim();
  const optC    = document.getElementById('q-c').value.trim();
  const optD    = document.getElementById('q-d').value.trim();
  const correct = document.getElementById('q-correct').value;
  const explain = document.getElementById('q-explain').value.trim();
  const imgFile = document.getElementById('q-img').files[0];
  const pdfFile = document.getElementById('q-pdf').files[0];
  const shQ     = document.getElementById('q-shuffle').checked;
  const shO     = document.getElementById('q-shuffle-opts').checked;
  if (!title||!qText||!optA||!optB||!optC||!optD) return toast('Fill in all required fields.','warn');
  const btn=document.getElementById('add-q-btn'); btn.disabled=true; btn.textContent='Saving…';
  const all=getQuizzes();
  let qz=all.find(q=>q.title===title&&q.lecturer===currentUser.name);
  if (!qz){qz={title,lecturer:currentUser.name,pace,difficulty:diff,shuffle:shQ,shuffleOptions:shO,questions:[]};all.push(qz);}
  else{qz.pace=pace;qz.difficulty=diff;qz.shuffle=shQ;qz.shuffleOptions=shO;}
  qz.questions.push({
    q:qText,options:[optA,optB,optC,optD],a:correct,explanation:explain||null,
    image:imgFile?await processImg(imgFile):null,
    pdf:pdfFile?await readFile(pdfFile):null
  });
  saveQuizzes(all);
  toast(`Question ${qz.questions.length} added to "${title}"!`,'success');
  ['q-text','q-a','q-b','q-c','q-d','q-explain'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('q-img').value=document.getElementById('q-pdf').value='';
  document.getElementById('img-lbl').textContent='📷 Add Image';
  document.getElementById('pdf-lbl').textContent='📄 Add PDF';
  btn.disabled=false; btn.textContent='+ Save Question';
  renderLecturer();
}

// ── Feedback summary ──
function renderFeedbackSummary() {
  const el=document.getElementById('feedback-summary'); if(!el) return;
  const fb=getFeedback();
  if (!fb.length){el.innerHTML='<p style="font-size:.78rem;color:var(--text-3)">No feedback yet.</p>';return;}
  const avg=(fb.reduce((s,f)=>s+f.rating,0)/fb.length).toFixed(1);
  el.innerHTML=`<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
    <span style="font-family:\'DM Mono\',monospace;font-size:1.8rem;font-weight:500;color:var(--teal)">${avg}</span>
    <div><div style="color:var(--amber);font-size:1rem">${'★'.repeat(Math.round(avg))}${'☆'.repeat(5-Math.round(avg))}</div>
    <div style="font-size:.72rem;color:var(--text-3)">${fb.length} response${fb.length!==1?'s':''}</div></div>
  </div>`;
  [...fb].reverse().slice(0,3).forEach(f=>{
    el.innerHTML+=`<div style="border-top:1px solid var(--border);padding:8px 0">
      <div style="font-size:.72rem;color:var(--text-3)">${f.user} · ${'★'.repeat(f.rating)} · ${f.date}</div>
      ${f.comment?`<div style="font-size:.8rem;color:var(--text-2);margin-top:3px">"${f.comment}"</div>`:''}
    </div>`;
  });
}
