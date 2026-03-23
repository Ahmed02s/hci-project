// ═══════════════════════════════════════
//  auth.js — Login / Signup page logic
// ═══════════════════════════════════════

window.onload = () => {
  // If already logged in, redirect to correct portal
  const user = getSession();
  if (user) redirectUser(user);
};

function switchAuth(type) {
  const isLogin = type === 'login';
  document.getElementById('login-form').classList.toggle('hidden', !isLogin);
  document.getElementById('signup-form').classList.toggle('hidden', isLogin);
  document.getElementById('login-tab').classList.toggle('active', isLogin);
  document.getElementById('signup-tab').classList.toggle('active', !isLogin);
}

function handleLogin() {
  const email  = document.getElementById('li-email').value.trim().toLowerCase();
  const pass   = document.getElementById('li-pass').value;
  const role   = document.getElementById('li-role').value;
  const users  = getUsers();
  const user   = users.find(u => u.email === email && u.pass === hashPass(pass) && u.role === role);
  if (!user) return toast('Invalid credentials. Check your role selection.', 'error');

  // Update streak
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  if (user.lastActive !== today) {
    user.streak = user.lastActive === yesterday ? (user.streak || 0) + 1 : 1;
    user.lastActive = today;
    saveUsers(users);
  }
  saveSession(user);
  redirectUser(user);
}

function handleSignup() {
  const name  = document.getElementById('su-name').value.trim();
  const email = document.getElementById('su-email').value.trim().toLowerCase();
  const pass  = document.getElementById('su-pass').value;
  const role  = document.getElementById('su-role').value;
  if (!name || !email || !pass) return toast('Please fill all fields.', 'warn');
  if (pass.length < 6) return toast('Password must be at least 6 characters.', 'warn');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast('Invalid email address.', 'warn');
  const users = getUsers();
  if (users.find(u => u.email === email)) return toast('Email already registered.', 'error');
  users.push({ name, email, pass: hashPass(pass), role, joined: new Date().toLocaleDateString(), streak: 0, lastActive: null });
  saveUsers(users);
  toast('Account created! Please sign in.', 'success');
  switchAuth('login');
  document.getElementById('li-email').value = email;
}

function forgotPassword() {
  showModal({
    title: '🔑 Reset Password',
    desc: 'Enter your registered email and a new password.',
    inputs: [
      { label: 'Email Address', type: 'email', ph: 'your@email.com' },
      { label: 'New Password (min 6 chars)', type: 'password', ph: '••••••••' }
    ],
    confirmText: 'Reset Password',
    onConfirm: ([email, newPass]) => {
      if (!email || !newPass) return toast('Fill both fields.', 'warn');
      if (newPass.length < 6) return toast('Password too short.', 'warn');
      const users = getUsers();
      const u = users.find(x => x.email === email.toLowerCase());
      if (!u) return toast('Email not found.', 'error');
      u.pass = hashPass(newPass);
      saveUsers(users);
      removeModal();
      toast('Password updated successfully!', 'success');
    }
  });
}

function redirectUser(user) {
  const map = { student: 'student.html', lecturer: 'lecturer.html', admin: 'admin.html' };
  window.location.href = map[user.role] || 'index.html';
}
