// ═══════════════════════════════════════════════════════════
//  EDUPULSE — HCI COMP 453 Project
//  Innovative Interaction Design: Emotionally-aware Assessment
// ═══════════════════════════════════════════════════════════

// ── Password hash ──
function hashPass(p){let h=0;for(let i=0;i<p.length;i++)h=Math.imul(31,h)+p.charCodeAt(i)|0;return'h'+Math.abs(h).toString(36)+p.length.toString(36)+p.charCodeAt(0).toString(36);}

// ── Shuffle ──
function shuffle(a){const r=[...a];for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]];}return r;}

// ── Access code ──
function genCode(){return Math.random().toString(36).slice(2,8).toUpperCase();}

// ── Encouragement messages (Emotional Interaction Design) ──
const ENCOURAGEMENTS=[
  "You're doing great, keep going! 💪",
  "Stay focused — one question at a time 🎯",
  "Trust your preparation. You've got this! ✨",
  "Take a breath. Read carefully. 🌿",
  "Every question is a chance to shine! ⭐",
  "Halfway there — you're on a roll! 🚀",
  "Almost done — finish strong! 🏁",
];

// ── Persuasive tip messages ──
const PRE_EXAM_TIPS=[
  "Tip: Read each question fully before answering.",
  "Tip: Flag questions you're unsure about and revisit them.",
  "Tip: Your first instinct is usually right.",
  "Tip: Eliminate obviously wrong answers first.",
  "Tip: Manage your time — don't dwell too long on one question.",
];

// ═══════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════
let users      = JSON.parse(localStorage.getItem('epUsers'))   || [];
let allQuizzes = JSON.parse(localStorage.getItem('epQuizzes'))  || [];
let results    = JSON.parse(localStorage.getItem('epResults'))  || [];
let currentUser= JSON.parse(localStorage.getItem('epSession'))  || null;
let feedback   = JSON.parse(localStorage.getItem('epFeedback')) || [];

let activeQuiz=null, shuffledQs=[], currentIdx=0;
let timerInt=null, timeLeft=0;
let userSelections={}, flags={};
let tabSwitches=0, examStartTime=null;
let currentMood='calm';
const MAX_TABS=3;

// ═══════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════
window.onload=()=>{
  // Migrate legacy passwords
  let m=false;
  users.forEach(u=>{if(!u.pass.startsWith('h')){u.pass=hashPass(u.pass);m=true;}});
  if(m)save('users');

  // Seed admin
  if(!users.find(u=>u.role==='admin')){
    users.push({name:'Super Admin',email:'admin@edupulse.pro',pass:hashPass('admin123'),role:'admin'});
    save('users');
  }

  initDark();
  createToasts();
  createDarkToggle();
  if(currentUser){
    currentUser=users.find(u=>u.email===currentUser.email)||currentUser;
    showDashboard(currentUser);
  }
};

function save(t){
  if(t==='users')   localStorage.setItem('epUsers',JSON.stringify(users));
  if(t==='quizzes') localStorage.setItem('epQuizzes',JSON.stringify(allQuizzes));
  if(t==='results') localStorage.setItem('epResults',JSON.stringify(results));
  if(t==='feedback')localStorage.setItem('epFeedback',JSON.stringify(feedback));
}

// ═══════════════════════════════════════════════
//  DARK MODE
// ═══════════════════════════════════════════════
function initDark(){
  const s=localStorage.getItem('epTheme');
  const p=window.matchMedia('(prefers-color-scheme: dark)').matches;
  if(s==='dark'||((!s)&&p))document.documentElement.setAttribute('data-theme','dark');
}
function isDark(){return document.documentElement.getAttribute('data-theme')==='dark';}
function createDarkToggle(){
  const b=document.createElement('button');
  b.className='dark-toggle no-print';b.title='Toggle dark mode';
  b.innerHTML=isDark()?'☀️':'🌙';
  b.onclick=()=>{
    const d=!isDark();
    d?document.documentElement.setAttribute('data-theme','dark'):document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('epTheme',d?'dark':'light');
    b.innerHTML=d?'☀️':'🌙';
  };
  document.body.appendChild(b);
}

// ═══════════════════════════════════════════════
//  TOAST
// ═══════════════════════════════════════════════
function createToasts(){if(!document.getElementById('toasts')){const c=document.createElement('div');c.id='toasts';c.className='toast-container no-print';document.body.appendChild(c);}}
function toast(msg,type='info',dur=3500){
  const icons={success:'✓',error:'✕',info:'ℹ',warn:'⚠'};
  const t=document.createElement('div');t.className=`toast ${type}`;
  t.innerHTML=`<span>${icons[type]||'ℹ'}</span><span>${msg}</span>`;
  document.getElementById('toasts').appendChild(t);
  setTimeout(()=>{t.style.opacity='0';t.style.transform='translateX(20px)';t.style.transition='.3s';setTimeout(()=>t.remove(),300);},dur);
}

// ═══════════════════════════════════════════════
//  MODAL
// ═══════════════════════════════════════════════
function showModal({title,desc='',inputs=[],confirmText='Confirm',confirmClass='primary',onConfirm,wide=false}){
  removeModal();
  const ov=document.createElement('div');ov.className='modal-overlay no-print';ov.id='modal-ov';
  ov.innerHTML=`<div class="modal-box" style="${wide?'max-width:560px':''}">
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
  ov.addEventListener('click',e=>{if(e.target===ov)removeModal();});
  document.getElementById('mc-btn').onclick=()=>{
    const vals=inputs.map((_,i)=>{const el=document.getElementById(`mi-${i}`);return el?el.value.trim():'';});
    onConfirm(vals);
  };
  if(inputs.length)setTimeout(()=>{const f=document.getElementById('mi-0');if(f)f.focus();},50);
}
function removeModal(){document.getElementById('modal-ov')?.remove();}

// ═══════════════════════════════════════════════
//  AUTH
// ═══════════════════════════════════════════════
function switchAuth(type){
  const l=type==='login';
  document.getElementById('login-form').classList.toggle('hidden',!l);
  document.getElementById('signup-form').classList.toggle('hidden',l);
  document.getElementById('login-tab').classList.toggle('active',l);
  document.getElementById('signup-tab').classList.toggle('active',!l);
}
function handleSignup(){
  const name=document.getElementById('su-name').value.trim();
  const email=document.getElementById('su-email').value.trim().toLowerCase();
  const pass=document.getElementById('su-pass').value;
  const role=document.getElementById('su-role').value;
  if(!name||!email||!pass)return toast('Please fill all fields.','warn');
  if(pass.length<6)return toast('Password must be at least 6 characters.','warn');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return toast('Invalid email address.','warn');
  if(users.find(u=>u.email===email))return toast('Email already registered.','error');
  users.push({name,email,pass:hashPass(pass),role,joined:new Date().toLocaleDateString(),streak:0,lastActive:null});
  save('users');
  toast('Account created! Please sign in.','success');
  switchAuth('login');
  document.getElementById('li-email').value=email;
}
function handleLogin(){
  const email=document.getElementById('li-email').value.trim().toLowerCase();
  const pass=document.getElementById('li-pass').value;
  const role=document.getElementById('li-role').value;
  const user=users.find(u=>u.email===email&&u.pass===hashPass(pass)&&u.role===role);
  if(!user)return toast('Invalid credentials. Check your role selection.','error');
  // Update streak (persuasive: daily engagement)
  const today=new Date().toDateString();
  if(user.lastActive!==today){
    const yesterday=new Date(Date.now()-86400000).toDateString();
    user.streak=user.lastActive===yesterday?(user.streak||0)+1:1;
    user.lastActive=today;
    save('users');
  }
  currentUser=user;
  localStorage.setItem('epSession',JSON.stringify(user));
  showDashboard(user);
}
function handleLogout(){localStorage.removeItem('epSession');location.reload();}
function forgotPassword(){
  showModal({
    title:'🔑 Reset Password',
    desc:'Enter your registered email and choose a new password.',
    inputs:[
      {label:'Email Address',type:'email',ph:'your@email.com'},
      {label:'New Password (min 6 chars)',type:'password',ph:'••••••••'}
    ],
    confirmText:'Reset Password',
    onConfirm:([email,newPass])=>{
      if(!email||!newPass)return toast('Fill both fields.','warn');
      if(newPass.length<6)return toast('Password too short.','warn');
      const u=users.find(x=>x.email===email.toLowerCase());
      if(!u)return toast('Email not found.','error');
      u.pass=hashPass(newPass);save('users');removeModal();
      toast('Password updated successfully!','success');
    }
  });
}
function hideAll(){
  ['auth-screen','student-dashboard','exam-screen','lecturer-screen','admin-screen','result-screen','review-screen']
    .forEach(id=>document.getElementById(id)?.classList.add('hidden'));
  const fl=document.getElementById('float-logout');
  if(fl)fl.style.display='';
}
function show(id){document.getElementById(id)?.classList.remove('hidden');}
function showDashboard(user){
  hideAll();addFloatingLogout();
  if(user.role==='admin'){show('admin-screen');renderAdmin();}
  else if(user.role==='lecturer'){show('lecturer-screen');renderLecturer();}
  else{show('student-dashboard');renderStudent();}
}
function addFloatingLogout(){
  if(document.getElementById('float-logout'))return;
  const b=document.createElement('button');
  b.id='float-logout';b.className='no-print';
  b.innerHTML='⏻ Logout';b.title='Logout';
  b.style.cssText='position:fixed;top:20px;right:72px;z-index:600;background:#fff;color:#f43f5e;border:2px solid #f43f5e;padding:7px 15px;border-radius:8px;font-family:inherit;font-size:.78rem;font-weight:700;cursor:pointer;box-shadow:0 4px 12px rgba(244,63,94,.2);transition:all .2s;';
  b.onmouseenter=()=>{b.style.background='#f43f5e';b.style.color='#fff';};
  b.onmouseleave=()=>{b.style.background='#fff';b.style.color='#f43f5e';};
  b.onclick=handleLogout;
  document.body.appendChild(b);
}

// ═══════════════════════════════════════════════
//  EMOTIONAL STATE / MOOD TRACKER
//  (HCI: Emotional Interaction — Chapter 6)
// ═══════════════════════════════════════════════
const MOODS={
  calm:    {label:'Feeling calm & ready',tip:'Great state for assessment!',colour:'var(--emerald)'},
  focus:   {label:'In focus mode',tip:'Channel that energy! 💡',colour:'var(--teal)'},
  anxious: {label:'A little anxious',tip:'Take a breath — you are prepared.',colour:'var(--amber)'},
  stressed:{label:'Feeling stressed',tip:'One question at a time. You can do this.',colour:'var(--rose)'},
};
function setMood(mood){
  currentMood=mood;
  document.querySelectorAll('.mood-dot').forEach(d=>{
    d.classList.toggle('active',d.dataset.mood===mood);
  });
  const info=MOODS[mood]||MOODS.calm;
  const lbl=document.getElementById('mood-label');
  const tip=document.getElementById('mood-tip');
  if(lbl)lbl.textContent=info.label;
  if(tip)tip.textContent=info.tip;
}

// ═══════════════════════════════════════════════
//  STUDENT DASHBOARD
// ═══════════════════════════════════════════════
function renderStudent(){
  const first=currentUser.name.split(' ')[0];
  document.getElementById('s-welcome').innerHTML=`Hello, <span style="color:var(--amber-2)">${first}</span> 👋`;

  const myRes=results.filter(r=>r.student===currentUser.name);
  const avg=myRes.length?Math.round(myRes.reduce((s,r)=>s+r.score,0)/myRes.length):null;
  document.getElementById('s-stat-avail').textContent=allQuizzes.length;
  document.getElementById('s-stat-taken').textContent=myRes.length;
  document.getElementById('s-stat-avg').textContent=avg!==null?`${avg}%`:'—';

  // Streak (persuasive)
  const streak=currentUser.streak||0;
  const streakEl=document.getElementById('student-streak');
  if(streakEl){
    streakEl.innerHTML=streak>0
      ?`<div class="streak-counter">🔥 ${streak}-day streak! Keep coming back daily to maintain it.</div>`
      :'';
  }

  // Achievements
  renderAchievements(myRes);

  // History
  const hist=document.getElementById('s-history');
  if(hist){
    hist.innerHTML='';
    if(!myRes.length){
      hist.innerHTML='<p style="text-align:center;color:var(--text-3);padding:20px;font-size:.82rem">No quiz history yet. Take your first quiz!</p>';
    } else {
      [...myRes].reverse().forEach(r=>{
        const cl=r.score>=70?'var(--emerald)':r.score>=50?'var(--amber)':'var(--rose)';
        hist.innerHTML+=`<div class="history-item">
          <div class="history-score" style="background:${cl}">${r.score}%</div>
          <div class="history-info">
            <div class="hname">${r.quiz}</div>
            <div class="hmeta">${r.date} · ${r.correct??'?'}/${r.total??'?'} correct</div>
          </div>
          ${r.reviewData?`<button class="btn-sm info" onclick='showReviewScreen(${JSON.stringify(r)})'>Review</button>`:''}
        </div>`;
      });
    }
  }

  // Leaderboard per quiz (social feature)
  renderLeaderboard();

  // Quiz cards
  const now=new Date();
  const container=document.getElementById('quiz-list');
  container.innerHTML='';
  const avail=allQuizzes.filter(q=>{
    if(q.open&&new Date(q.open)>now)return false;
    if(q.close&&new Date(q.close)<now)return false;
    return true;
  });
  if(!avail.length){
    container.innerHTML='<div class="empty-state"><div class="icon">📋</div><p>No assessments available right now.<br>Check back soon!</p></div>';
    return;
  }
  avail.forEach(q=>{
    const attempt=results.find(r=>r.student===currentUser.name&&r.quiz===q.title&&r.lecturer===q.lecturer);
    const diff=q.difficulty||'medium';
    const pips=['1','2','3'].map((n,i)=>`<div class="diff-pip ${i<(diff==='easy'?1:diff==='medium'?2:3)?`on ${diff}`:''}"></div>`).join('');
    let badge='';
    if(attempt){
      const cl=attempt.score>=70?'pass':attempt.score>=50?'mid':'fail';
      badge=`<div class="score-badge ${cl}">${attempt.score>=70?'🏆':attempt.score>=50?'⚡':'📌'} ${attempt.score}%</div>`;
    }
    const schedBadge=q.close?`<span class="tag amber" style="font-size:.6rem">Closes ${new Date(q.close).toLocaleDateString()}</span>`:'';
    container.innerHTML+=`
      <div class="quiz-card">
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
          ?`<div style="display:flex;gap:8px">
              <button class="btn secondary full-width" disabled style="flex:2;font-size:.8rem">✓ Completed ${attempt.date}</button>
              ${attempt.reviewData?`<button class="btn ghost" onclick='showReviewScreen(${JSON.stringify(attempt)})' style="flex:1;font-size:.8rem">Review</button>`:''}
            </div>`
          :`<button onclick="promptAccess('${q.title}','${q.lecturer}')" class="btn primary full-width">Start Assessment →</button>`}
      </div>`;
  });
}

function renderAchievements(myRes){
  const el=document.getElementById('achievements-row');
  if(!el)return;
  const has1=myRes.length>=1;
  const hasPerfect=myRes.some(r=>r.score===100);
  const hasStreak=(currentUser.streak||0)>=3;
  const hasFast=myRes.some(r=>r.timeTaken&&r.timeTaken<r.total*20);
  el.innerHTML=`
    <div class="achievement-badge badge-first ${has1?'':'locked'}" title="Complete your first quiz">🎓 First Quiz</div>
    <div class="achievement-badge badge-perfect ${hasPerfect?'':'locked'}" title="Score 100%">💎 Perfect Score</div>
    <div class="achievement-badge badge-streak ${hasStreak?'':'locked'}" title="3-day login streak">🔥 On Fire</div>
    <div class="achievement-badge badge-fast ${hasFast?'':'locked'}" title="Finish a quiz in record time">⚡ Speed Run</div>
  `;
}

function renderLeaderboard(){
  const lb=document.getElementById('leaderboard-list');
  if(!lb)return;
  lb.innerHTML='';
  // Compute top students by average score
  const byStudent={};
  results.forEach(r=>{
    if(!byStudent[r.student])byStudent[r.student]={scores:[],name:r.student};
    byStudent[r.student].scores.push(r.score);
  });
  const ranked=Object.values(byStudent)
    .map(s=>({name:s.name,avg:Math.round(s.scores.reduce((a,b)=>a+b,0)/s.scores.length),count:s.scores.length}))
    .sort((a,b)=>b.avg-a.avg).slice(0,5);
  if(!ranked.length){lb.innerHTML='<p style="text-align:center;color:var(--text-3);padding:16px;font-size:.78rem">No data yet. Be the first to complete a quiz!</p>';return;}
  const max=ranked[0].avg;
  ranked.forEach((s,i)=>{
    const rankCl=i===0?'gold':i===1?'silver':i===2?'bronze':'other';
    const isMe=s.name===currentUser.name;
    lb.innerHTML+=`<div class="leaderboard-item" style="${isMe?'background:var(--teal-light);border-radius:7px;':''}">
      <div class="lb-rank ${rankCl}">${i+1}</div>
      <div class="lb-name">${s.name}${isMe?' <span style="font-size:.65rem;color:var(--teal)">(you)</span>':''}</div>
      <div class="lb-bar-wrap"><div class="lb-bar" style="width:${Math.round((s.avg/max)*100)}%"></div></div>
      <div class="lb-score">${s.avg}%</div>
    </div>`;
  });
}

// ═══════════════════════════════════════════════
//  ACCESS CODE PROMPT
// ═══════════════════════════════════════════════
function promptAccess(title,lecturer){
  const q=allQuizzes.find(x=>x.title===title&&x.lecturer===lecturer);
  if(!q)return toast('Quiz not found.','error');
  if(q.code){
    showModal({
      title:'🔒 Access Code Required',
      desc:`Enter the access code from your lecturer to unlock "${q.title}".`,
      inputs:[{label:'Access Code',ph:'XXXXXX'}],
      confirmText:'Unlock',
      onConfirm:([code])=>{
        if(code.trim().toUpperCase()!==q.code.toUpperCase())return toast('Incorrect code.','error');
        removeModal();startCountdown(title,lecturer);
      }
    });
  } else {startCountdown(title,lecturer);}
}

// ═══════════════════════════════════════════════
//  COUNTDOWN (Persuasive: preparation priming)
// ═══════════════════════════════════════════════
function startCountdown(title,lecturer){
  const tip=PRE_EXAM_TIPS[Math.floor(Math.random()*PRE_EXAM_TIPS.length)];
  const ov=document.createElement('div');
  ov.className='countdown-overlay no-print';ov.id='cdn-ov';
  ov.innerHTML=`<div class="countdown-quiz">${title}</div>
    <div class="countdown-label">Starting in</div>
    <div class="countdown-num" id="cdn">3</div>
    <div class="countdown-tip">${tip}</div>`;
  document.body.appendChild(ov);
  let n=3;
  const iv=setInterval(()=>{
    n--;
    const el=document.getElementById('cdn');
    if(el){el.style.animation='none';el.offsetHeight;el.style.animation='';el.textContent=n>0?n:'GO!';}
    if(n<=0){clearInterval(iv);setTimeout(()=>{ov.remove();startExam(title,lecturer);},700);}
  },1000);
}

// ═══════════════════════════════════════════════
//  EXAM ENGINE
// ═══════════════════════════════════════════════
function startExam(title,lecturer){
  activeQuiz=allQuizzes.find(q=>q.title===title&&q.lecturer===lecturer);
  if(!activeQuiz?.questions?.length)return toast('This quiz has no questions.','error');

  shuffledQs=activeQuiz.shuffle
    ?shuffle(activeQuiz.questions).map(q=>activeQuiz.shuffleOptions?shuffleOptions(q):q)
    :activeQuiz.questions.map(q=>activeQuiz.shuffleOptions?shuffleOptions(q):q);

  hideAll();show('exam-screen');
  document.getElementById('float-logout').style.display='none';
  currentIdx=0;userSelections={};flags={};tabSwitches=0;
  examStartTime=Date.now();
  document.getElementById('exam-quiz-name').textContent=activeQuiz.title;
  document.getElementById('cheat-banner').classList.remove('show');
  updateEncouragement();

  timeLeft=shuffledQs.length*parseInt(activeQuiz.pace);
  clearInterval(timerInt);
  timerInt=setInterval(()=>{
    timeLeft--;
    const m=Math.floor(timeLeft/60),s=timeLeft%60;
    const el=document.getElementById('timer');
    el.textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    el.className=timeLeft<=0?'':timeLeft<=60?'timer-stress':timeLeft<=120?'timer-warn':'timer-focus';
    updateCogLoad();
    if(timeLeft<=0){clearInterval(timerInt);finishExam();}
  },1000);

  document.addEventListener('visibilitychange',handleVisibility);
  showQuestion();
}

function shuffleOptions(q){
  const ls=['A','B','C','D'];
  const cTxt=q.options[ls.indexOf(q.a)];
  const nOpts=shuffle(q.options);
  return{...q,options:nOpts,a:ls[nOpts.indexOf(cTxt)]};
}

function handleVisibility(){
  if(document.hidden&&activeQuiz){
    tabSwitches++;
    const b=document.getElementById('cheat-banner');
    const rem=MAX_TABS-tabSwitches;
    if(tabSwitches>=MAX_TABS){
      b.innerHTML='⚠ Tab switching limit reached! Auto-submitting…';b.classList.add('show');
      toast('Auto-submitting due to repeated tab switching.','error',5000);
      setTimeout(()=>finishExam(),2000);
    } else {
      b.innerHTML=`⚠ Tab switch #${tabSwitches} detected. ${rem} warning${rem!==1?'s':''} left before auto-submit.`;
      b.classList.add('show');
      toast(`Warning: tab switch ${tabSwitches}/${MAX_TABS}.`,'warn');
    }
  }
}

function updateEncouragement(){
  const el=document.getElementById('exam-encouragement');
  if(!el)return;
  const pct=Object.keys(userSelections).length/Math.max(shuffledQs.length,1);
  const idx=Math.floor(pct*(ENCOURAGEMENTS.length-1));
  el.textContent=ENCOURAGEMENTS[idx];
}

function updateCogLoad(){
  const el=document.getElementById('cog-fill');
  const note=document.getElementById('cog-note');
  if(!el)return;
  const answered=Object.keys(userSelections).length;
  const total=shuffledQs.length;
  const timePct=1-(timeLeft/(total*parseInt(activeQuiz.pace)));
  const answerPct=answered/total;
  const load=Math.round(((timePct*0.6)+(1-answerPct)*0.4)*100);
  el.style.width=`${Math.min(load,100)}%`;
  el.style.background=load<40?'var(--emerald)':load<70?'var(--amber)':'var(--rose)';
  if(note)note.textContent=load<40?'Low — you\'re in control':load<70?'Moderate — stay focused':'High — breathe & pace yourself';
}

function showQuestion(){
  const q=shuffledQs[currentIdx];
  const total=shuffledQs.length;
  document.getElementById('q-num').textContent=`Question ${currentIdx+1} of ${total}`;
  document.getElementById('question-text').textContent=q.q;
  const media=document.getElementById('media-area');media.innerHTML='';
  if(q.image)media.innerHTML+=`<img src="${q.image}" alt="Question image" style="max-width:100%;border-radius:9px;border:1.5px solid var(--border)">`;
  if(q.pdf)media.innerHTML+=`<a href="${q.pdf}" target="_blank" class="btn secondary" style="font-size:.8rem;margin-bottom:10px">📄 Reference PDF</a>`;
  const form=document.getElementById('options-form');form.innerHTML='';
  q.options.forEach((opt,i)=>{
    const l=String.fromCharCode(65+i);
    const checked=userSelections[currentIdx]===l;
    form.innerHTML+=`<label class="opt-label ${checked?'selected':''}" onclick="selectOpt(this,'${l}')">
      <input type="radio" name="ans" value="${l}" ${checked?'checked':''}>
      <span class="opt-letter">${l}</span>
      <span class="opt-text">${opt}</span>
    </label>`;
  });
  document.getElementById('pb-fill').style.width=`${(currentIdx/total)*100}%`;
  document.getElementById('pb-label').textContent=`${currentIdx+1} / ${total}`;
  updateEncouragement();
  renderGrid();
}

function selectOpt(label,val){
  document.querySelectorAll('.opt-label').forEach(l=>l.classList.remove('selected'));
  label.classList.add('selected');
  userSelections[currentIdx]=val;
  renderGrid();updateEncouragement();
}

function nextQuestion(){
  const sel=document.querySelector('input[name="ans"]:checked');
  if(sel)userSelections[currentIdx]=sel.value;
  if(currentIdx<shuffledQs.length-1){currentIdx++;showQuestion();}
  else{
    const un=shuffledQs.length-Object.keys(userSelections).length;
    showModal({
      title:'📋 Submit Assessment',
      desc:un>0?`⚠ You have ${un} unanswered question${un>1?'s':''}. Submit anyway?`:'All questions answered. Ready to submit?',
      confirmText:'Submit Now',confirmClass:un>0?'danger':'success',
      onConfirm:()=>{removeModal();finishExam();}
    });
  }
}
function prevQuestion(){if(currentIdx>0){currentIdx--;showQuestion();}}
function toggleFlag(){
  flags[currentIdx]=!flags[currentIdx];renderGrid();
  toast(flags[currentIdx]?'Question flagged for review.':'Flag removed.',flags[currentIdx]?'warn':'info',1600);
}
function renderGrid(){
  const g=document.getElementById('question-grid');g.innerHTML='';
  shuffledQs.forEach((_,i)=>{
    const b=document.createElement('div');
    b.className=['grid-box',i===currentIdx?'current':'',userSelections[i]?'answered':'',flags[i]?'flagged':''].join(' ').trim();
    b.textContent=i+1;
    b.onclick=()=>{
      const s=document.querySelector('input[name="ans"]:checked');
      if(s)userSelections[currentIdx]=s.value;
      currentIdx=i;showQuestion();
    };
    g.appendChild(b);
  });
}

function finishExam(){
  clearInterval(timerInt);
  document.removeEventListener('visibilitychange',handleVisibility);
  const timeTaken=Math.round((Date.now()-examStartTime)/1000);
  let correct=0;
  const reviewData=shuffledQs.map((q,i)=>{
    const ok=userSelections[i]===q.a;
    if(ok)correct++;
    return{q:q.q,options:q.options,correct:q.a,selected:userSelections[i]||null,explanation:q.explanation||null,isCorrect:ok};
  });
  const total=shuffledQs.length;
  const score=Math.round((correct/total)*100);
  const entry={student:currentUser.name,quiz:activeQuiz.title,lecturer:activeQuiz.lecturer,score,correct,total,timeTaken,date:new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}),reviewData};
  results.push(entry);save('results');
  activeQuiz=null;
  showResultScreen(entry);
}

// ═══════════════════════════════════════════════
//  RESULT (Emotional feedback)
// ═══════════════════════════════════════════════
const RESULT_EMOTIONS={
  high:  {emoji:'🎉',msg:'Outstanding work! You really know your stuff.'},
  mid:   {emoji:'👍',msg:'Good effort! A bit more practice and you\'ll ace it.'},
  pass:  {emoji:'✅',msg:'You passed! Keep building on this foundation.'},
  fail:  {emoji:'💪',msg:'Don\'t give up — every attempt makes you stronger.'},
};
function showResultScreen(entry){
  hideAll();show('result-screen');
  document.getElementById('float-logout').style.display='';
  document.getElementById('slip-name').textContent=entry.student;
  document.getElementById('slip-quiz').textContent=entry.quiz;
  document.getElementById('slip-date').textContent=entry.date;
  document.getElementById('slip-correct').textContent=`${entry.correct} / ${entry.total}`;
  document.getElementById('slip-score').textContent=`${entry.score}%`;
  const grade=entry.score>=80?'Distinction':entry.score>=70?'Credit':entry.score>=50?'Pass':'Fail';
  const gradeEl=document.getElementById('slip-grade');
  gradeEl.textContent=grade;
  gradeEl.style.color=entry.score>=70?'var(--emerald)':entry.score>=50?'var(--amber)':'var(--rose)';
  // Emotional feedback
  const emo=entry.score>=80?RESULT_EMOTIONS.high:entry.score>=70?RESULT_EMOTIONS.mid:entry.score>=50?RESULT_EMOTIONS.pass:RESULT_EMOTIONS.fail;
  document.getElementById('result-emotion-emoji').textContent=emo.emoji;
  document.getElementById('result-emotion-msg').textContent=emo.msg;
  // Review button
  const rb=document.getElementById('review-btn');
  if(rb)rb.onclick=()=>showReviewScreen(entry);
}

// ═══════════════════════════════════════════════
//  ANSWER REVIEW
// ═══════════════════════════════════════════════
function showReviewScreen(entry){
  hideAll();show('review-screen');
  document.getElementById('rv-name').textContent=entry.student;
  document.getElementById('rv-quiz').textContent=entry.quiz;
  document.getElementById('rv-score').textContent=`${entry.score}%`;
  document.getElementById('rv-score').className=`score-badge ${entry.score>=70?'pass':entry.score>=50?'mid':'fail'}`;
  const c=document.getElementById('review-items');c.innerHTML='';
  entry.reviewData.forEach((rd,i)=>{
    let optsHtml='';
    rd.options.forEach((opt,oi)=>{
      const l=String.fromCharCode(65+oi);
      let cl='opt-label review-mode';
      if(l===rd.correct)cl+=' review-show-ans';
      else if(l===rd.selected&&!rd.isCorrect)cl+=' review-wrong';
      optsHtml+=`<div class="${cl}"><span class="opt-letter">${l}</span><span class="opt-text">${opt}</span></div>`;
    });
    c.innerHTML+=`<div class="review-item ${rd.isCorrect?'correct':'wrong'}">
      <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px">
        <span style="font-size:1.1rem;flex-shrink:0">${rd.isCorrect?'✅':'❌'}</span>
        <span style="font-size:.65rem;font-weight:700;color:var(--text-3);text-transform:uppercase;letter-spacing:.5px;flex-shrink:0;padding-top:3px">Q${i+1}</span>
        <span style="font-size:.9rem;font-weight:600;flex:1;line-height:1.55">${rd.q}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">${optsHtml}</div>
      ${!rd.isCorrect&&rd.selected?`<div style="font-size:.75rem;color:var(--text-3);margin-top:8px">Your answer: <strong style="color:var(--rose)">${rd.selected}</strong> · Correct: <strong style="color:var(--emerald)">${rd.correct}</strong></div>`:''}
      ${rd.explanation?`<div class="review-explanation">💡 ${rd.explanation}</div>`:''}
    </div>`;
  });
}
function backFromReview(){hideAll();showDashboard(currentUser);}

// ═══════════════════════════════════════════════
//  USABILITY FEEDBACK (HCI: Data Gathering Ch.8)
// ═══════════════════════════════════════════════
let selectedRating=0;
function setRating(n){
  selectedRating=n;
  document.querySelectorAll('.star').forEach((s,i)=>s.classList.toggle('active',i<n));
}
function submitFeedback(){
  const comment=document.getElementById('feedback-comment')?.value.trim()||'';
  if(!selectedRating)return toast('Please select a star rating.','warn');
  feedback.push({user:currentUser?.name||'Anonymous',rating:selectedRating,comment,date:new Date().toLocaleDateString()});
  save('feedback');
  const sent=document.getElementById('feedback-sent');
  if(sent){sent.style.display='block';sent.textContent='✓ Thank you for your feedback!';}
  document.querySelectorAll('.star').forEach(s=>s.classList.remove('active'));
  if(document.getElementById('feedback-comment'))document.getElementById('feedback-comment').value='';
  selectedRating=0;
  toast('Feedback submitted. Thank you!','success');
}

// ═══════════════════════════════════════════════
//  LECTURER
// ═══════════════════════════════════════════════
function renderLecturer(){
  const myRes=results.filter(r=>r.lecturer===currentUser.name);
  const myQ=allQuizzes.filter(q=>q.lecturer===currentUser.name);
  const avg=myRes.length?Math.round(myRes.reduce((s,r)=>s+r.score,0)/myRes.length):0;
  document.getElementById('l-stat-q').textContent=myQ.length;
  document.getElementById('l-stat-s').textContent=new Set(myRes.map(r=>r.student)).size;
  document.getElementById('l-stat-a').textContent=myRes.length;
  document.getElementById('l-stat-avg').textContent=myRes.length?`${avg}%`:'—';

  const body=document.getElementById('results-body');body.innerHTML='';
  myRes.forEach(r=>{
    const gi=results.findIndex(x=>x===r);
    const cl=r.score>=70?'pass':r.score>=50?'mid':'fail';
    body.innerHTML+=`<tr>
      <td><strong>${r.student}</strong></td>
      <td>${r.quiz}</td>
      <td><span class="score-badge ${cl}" style="display:inline-flex">${r.score}%</span></td>
      <td>${r.date}</td>
      <td style="display:flex;gap:5px">
        <button onclick="resetAttempt(${gi})" class="btn-sm danger">↺ Reset</button>
        ${r.reviewData?`<button onclick='showReviewScreen(${JSON.stringify(r)})' class="btn-sm info">Review</button>`:''}
      </td>
    </tr>`;
  });
  if(!myRes.length)body.innerHTML=`<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-3)">No results yet.</td></tr>`;

  const sel=document.getElementById('manage-quiz-sel');
  sel.innerHTML='<option value="">— Select Quiz —</option>';
  myQ.forEach(q=>sel.innerHTML+=`<option value="${q.title}">${q.title} (${q.questions.length}q)</option>`);

  // Feedback summary for admin
  renderFeedbackSummary();
}

function renderFeedbackSummary(){
  const el=document.getElementById('feedback-summary');if(!el)return;
  if(!feedback.length){el.innerHTML='<p style="font-size:.78rem;color:var(--text-3)">No usability feedback yet.</p>';return;}
  const avg=(feedback.reduce((s,f)=>s+f.rating,0)/feedback.length).toFixed(1);
  el.innerHTML=`<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
    <span style="font-family:'DM Mono',monospace;font-size:1.8rem;font-weight:500;color:var(--teal)">${avg}</span>
    <div><div style="color:var(--amber);font-size:1rem">${'★'.repeat(Math.round(avg))}${'☆'.repeat(5-Math.round(avg))}</div>
    <div style="font-size:.72rem;color:var(--text-3)">${feedback.length} response${feedback.length!==1?'s':''}</div></div>
  </div>`;
  [...feedback].reverse().slice(0,3).forEach(f=>{
    el.innerHTML+=`<div style="border-top:1px solid var(--border);padding:8px 0">
      <div style="font-size:.72rem;color:var(--text-3)">${f.user} · ${'★'.repeat(f.rating)} · ${f.date}</div>
      ${f.comment?`<div style="font-size:.8rem;color:var(--text-2);margin-top:3px">"${f.comment}"</div>`:''}
    </div>`;
  });
}

function renderQuestionBank(){
  const title=document.getElementById('manage-quiz-sel').value;
  const disp=document.getElementById('q-bank-disp');disp.innerHTML='';
  if(!title)return;
  const qz=allQuizzes.find(q=>q.title===title&&q.lecturer===currentUser.name);
  if(!qz?.questions?.length){
    disp.innerHTML='<p style="text-align:center;color:var(--text-3);padding:16px;font-size:.82rem">No questions yet.</p>';return;
  }
  // Code display
  const cd=document.getElementById('quiz-code-display');
  if(cd){
    cd.innerHTML=qz.code
      ?`<div style="margin-bottom:12px"><label style="font-size:.68rem;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:var(--text-3);display:block;margin-bottom:6px">Access Code</label>
         <span class="access-code" onclick="copyCode('${qz.code}')" title="Click to copy">${qz.code} <span style="font-size:.7rem;opacity:.5">📋</span></span>
         <button onclick="removeCode('${title}')" class="btn-sm danger" style="margin-left:8px">Remove</button></div>`
      :`<button onclick="setCode('${title}')" class="btn secondary" style="width:100%;margin-bottom:12px;font-size:.8rem">🔒 Generate Access Code</button>`;
  }
  qz.questions.forEach((q,i)=>{
    disp.innerHTML+=`<div class="q-bank-item">
      <span class="qi">${String(i+1).padStart(2,'0')}</span>
      <span class="qt">${q.q.substring(0,52)}${q.q.length>52?'…':''}</span>
      <div class="q-bank-actions">
        <button onclick="editQuestion('${title}',${i})" class="btn-sm info">Edit</button>
        <button onclick="delQuestion('${title}',${i})" class="btn-sm danger">Del</button>
      </div>
    </div>`;
  });
}

function copyCode(code){
  navigator.clipboard.writeText(code).then(()=>toast(`Code ${code} copied!`,'success')).catch(()=>toast(code,'info',6000));
}
function setCode(title){
  const qz=allQuizzes.find(q=>q.title===title&&q.lecturer===currentUser.name);if(!qz)return;
  qz.code=genCode();save('quizzes');renderQuestionBank();toast(`Access code set: ${qz.code}`,'success',5000);
}
function removeCode(title){
  const qz=allQuizzes.find(q=>q.title===title&&q.lecturer===currentUser.name);if(!qz)return;
  delete qz.code;save('quizzes');renderQuestionBank();toast('Access code removed.','info');
}

function editQuestion(title,idx){
  const qz=allQuizzes.find(q=>q.title===title&&q.lecturer===currentUser.name);if(!qz)return;
  const q=qz.questions[idx];
  showModal({
    title:`✏️ Edit Question ${idx+1}`,desc:'Update question details below.',wide:true,
    inputs:[
      {label:'Question Text',type:'textarea',ph:'Question…',val:q.q},
      {label:'Option A',ph:'Option A',val:q.options[0]},
      {label:'Option B',ph:'Option B',val:q.options[1]},
      {label:'Option C',ph:'Option C',val:q.options[2]},
      {label:'Option D',ph:'Option D',val:q.options[3]},
      {label:'Correct Answer',type:'select',options:[{v:'A',l:'A'},{v:'B',l:'B'},{v:'C',l:'C'},{v:'D',l:'D'}]},
      {label:'Explanation (optional)',type:'textarea',ph:'Why is this correct?',val:q.explanation||''}
    ],
    confirmText:'Save Changes',
    onConfirm:([qText,a,b,c,d,correct,explanation])=>{
      if(!qText||!a||!b||!c||!d)return toast('Fill all required fields.','warn');
      qz.questions[idx]={...q,q:qText,options:[a,b,c,d],a:correct,explanation:explanation||null};
      save('quizzes');removeModal();renderQuestionBank();toast('Question updated!','success');
    }
  });
  setTimeout(()=>{const s=document.getElementById('mi-5');if(s)s.value=q.a;},60);
}

function delQuestion(title,idx){
  showModal({title:'Delete Question?',desc:'Permanently remove this question from the quiz.',confirmText:'Delete',confirmClass:'danger',
    onConfirm:()=>{
      const qz=allQuizzes.find(q=>q.title===title&&q.lecturer===currentUser.name);if(!qz)return;
      qz.questions.splice(idx,1);save('quizzes');removeModal();renderQuestionBank();toast('Question deleted.','success');
    }
  });
}

function resetAttempt(gi){
  const r=results[gi];
  showModal({title:'Reset Attempt?',desc:`Delete ${r?.student}'s result for "${r?.quiz}"? They can retake.`,confirmText:'Reset',confirmClass:'danger',
    onConfirm:()=>{results.splice(gi,1);save('results');removeModal();renderLecturer();toast('Attempt reset.','success');}
  });
}

function clearQuizResults(){
  const title=document.getElementById('manage-quiz-sel').value;
  showModal({
    title:'Clear Quiz Results',desc:title?`Delete ALL results for "${title}"?`:'Enter quiz title to clear.',
    inputs:title?[]:[{label:'Quiz Title',ph:'Exact title'}],confirmText:'Clear All',confirmClass:'danger',
    onConfirm:([inp])=>{
      const t=title||inp;if(!t)return toast('No quiz specified.','warn');
      const before=results.length;
      results=results.filter(r=>!(r.quiz===t&&r.lecturer===currentUser.name));
      save('results');removeModal();renderLecturer();toast(`Cleared ${before-results.length} result(s).`,'success');
    }
  });
}

function downloadResultsCSV(){
  const myRes=results.filter(r=>r.lecturer===currentUser.name);
  if(!myRes.length)return toast('No results to export.','warn');
  let csv='Student,Quiz,Score,Correct,Total,Time (s),Date\n';
  myRes.forEach(r=>csv+=`"${r.student}","${r.quiz}",${r.score}%,${r.correct||''},${r.total||''},${r.timeTaken||''},"${r.date}"\n`);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  a.download=`results_${Date.now()}.csv`;a.click();
  toast('CSV exported!','success');
}

async function addQuestion(){
  const title=document.getElementById('q-title').value.trim();
  const pace=parseInt(document.getElementById('q-pace').value)||60;
  const diff=document.getElementById('q-diff').value;
  const qText=document.getElementById('q-text').value.trim();
  const optA=document.getElementById('q-a').value.trim();
  const optB=document.getElementById('q-b').value.trim();
  const optC=document.getElementById('q-c').value.trim();
  const optD=document.getElementById('q-d').value.trim();
  const correct=document.getElementById('q-correct').value;
  const explain=document.getElementById('q-explain').value.trim();
  const imgFile=document.getElementById('q-img').files[0];
  const pdfFile=document.getElementById('q-pdf').files[0];
  const shQ=document.getElementById('q-shuffle').checked;
  const shO=document.getElementById('q-shuffle-opts').checked;
  if(!title||!qText||!optA||!optB||!optC||!optD)return toast('Fill in all required fields.','warn');
  const btn=document.getElementById('add-q-btn');
  btn.disabled=true;btn.textContent='Saving…';
  let qz=allQuizzes.find(q=>q.title===title&&q.lecturer===currentUser.name);
  if(!qz){qz={title,lecturer:currentUser.name,pace,difficulty:diff,shuffle:shQ,shuffleOptions:shO,questions:[]};allQuizzes.push(qz);}
  else{qz.pace=pace;qz.difficulty=diff;qz.shuffle=shQ;qz.shuffleOptions=shO;}
  qz.questions.push({
    q:qText,options:[optA,optB,optC,optD],a:correct,
    explanation:explain||null,
    image:imgFile?await processImg(imgFile):null,
    pdf:pdfFile?await readFile(pdfFile):null
  });
  save('quizzes');
  toast(`Question ${qz.questions.length} added to "${title}"!`,'success');
  ['q-text','q-a','q-b','q-c','q-d','q-explain'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('q-img').value=document.getElementById('q-pdf').value='';
  document.getElementById('img-lbl').textContent='📷 Add Image';
  document.getElementById('pdf-lbl').textContent='📄 Add PDF';
  btn.disabled=false;btn.textContent='+ Save Question';
  renderLecturer();
}

function saveSchedule(){
  const title=document.getElementById('manage-quiz-sel').value;
  if(!title)return toast('Select a quiz first.','warn');
  const qz=allQuizzes.find(q=>q.title===title&&q.lecturer===currentUser.name);if(!qz)return;
  const open=document.getElementById('sched-open').value;
  const close=document.getElementById('sched-close').value;
  if(open&&close&&new Date(open)>=new Date(close))return toast('Open date must be before close date.','warn');
  qz.open=open||null;qz.close=close||null;
  save('quizzes');toast('Schedule saved!','success');
}

function triggerFile(inputId,lblId){
  document.getElementById(inputId).click();
  document.getElementById(inputId).onchange=e=>{
    const name=e.target.files[0]?.name||(inputId.includes('img')?'📷 Add Image':'📄 Add PDF');
    document.getElementById(lblId).textContent=name.length>24?name.substring(0,24)+'…':name;
  };
}
function readFile(f){return new Promise(r=>{const rd=new FileReader();rd.readAsDataURL(f);rd.onload=()=>r(rd.result);});}
async function processImg(f){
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
function loadSchedule(){
  const title=document.getElementById('manage-quiz-sel')?.value;if(!title)return;
  const qz=allQuizzes.find(q=>q.title===title&&q.lecturer===currentUser?.name);if(!qz)return;
  const toLocal=dt=>dt?new Date(dt).toISOString().slice(0,16):'';
  document.getElementById('sched-open').value=toLocal(qz.open);
  document.getElementById('sched-close').value=toLocal(qz.close);
}

// ═══════════════════════════════════════════════
//  ADMIN
// ═══════════════════════════════════════════════
function renderAdmin(){
  document.getElementById('a-stat-u').textContent=users.filter(u=>u.role!=='admin').length;
  document.getElementById('a-stat-q').textContent=allQuizzes.length;
  document.getElementById('a-stat-r').textContent=results.length;
  document.getElementById('a-stat-f').textContent=feedback.length;
  const list=document.getElementById('user-list');list.innerHTML='';
  const cols=['#0d7377','#f59e0b','#10b981','#7c3aed','#f43f5e','#0891b2'];
  users.filter(u=>u.role!=='admin').forEach((u,i)=>{
    list.innerHTML+=`<div class="user-item">
      <div class="u-avatar" style="background:${cols[i%cols.length]}">${u.name.charAt(0).toUpperCase()}</div>
      <div class="u-info"><div class="name">${u.name}</div><div class="email">${u.email}</div></div>
      <span class="role-pill ${u.role}">${u.role}</span>
      <button onclick="delUser(${users.indexOf(u)})" class="btn-sm danger">Del</button>
    </div>`;
  });
  if(!users.filter(u=>u.role!=='admin').length)list.innerHTML='<p style="text-align:center;padding:18px;color:var(--text-3);font-size:.82rem">No users registered yet.</p>';

  // Feedback in admin
  const fb=document.getElementById('admin-feedback');
  if(fb){
    if(!feedback.length){fb.innerHTML='<p style="font-size:.78rem;color:var(--text-3)">No feedback submitted yet.</p>';return;}
    const avg=(feedback.reduce((s,f)=>s+f.rating,0)/feedback.length).toFixed(1);
    fb.innerHTML=`<div style="font-size:1.6rem;font-weight:600;font-family:\'DM Mono\',monospace;color:var(--teal);margin-bottom:8px">${avg} <span style="color:var(--amber)">${'★'.repeat(Math.round(avg))}</span><span style="font-size:.9rem;color:var(--text-3)"> / 5 (${feedback.length} responses)</span></div>`;
    feedback.forEach(f=>{
      fb.innerHTML+=`<div style="border-top:1px solid var(--border);padding:8px 0"><div style="font-size:.72rem;color:var(--text-3)">${f.user} · ${'★'.repeat(f.rating)} · ${f.date}</div>${f.comment?`<div style="font-size:.8rem;margin-top:2px">"${f.comment}"</div>`:''}</div>`;
    });
  }
}
function delUser(i){
  showModal({title:'Delete User?',desc:`Delete ${users[i].name}? This cannot be undone.`,confirmText:'Delete',confirmClass:'danger',
    onConfirm:()=>{users.splice(i,1);save('users');removeModal();renderAdmin();toast('User deleted.','success');}
  });
}
function wipeSystem(){
  showModal({title:'⚠ Factory Reset',desc:'Permanently erase ALL data: users, quizzes, results, and feedback. The default admin will be recreated.',confirmText:'RESET EVERYTHING',confirmClass:'danger',
    onConfirm:()=>{localStorage.clear();location.reload();}
  });
}
