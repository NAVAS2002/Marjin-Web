// ===================================
// MARJIN - Login Logic
// ===================================

// Demo credentials
const DEMO_USERS = {
  admin: {
    email: 'admin@marjin.ec',
    password: 'admin1234',
    role: 'admin',
    name: 'Administradora',
    redirect: 'dashboard-admin.html'
  },
  worker: {
    email: 'trabajadora@marjin.ec',
    password: 'marjin2024',
    role: 'worker',
    name: 'Ana González',
    redirect: 'dashboard-worker.html'
  }
};

// ---- Fill demo credentials ----
function fillDemo(role) {
  const user = DEMO_USERS[role];
  document.getElementById('email').value = user.email;
  document.getElementById('password').value = user.password;
  document.getElementById('email').dispatchEvent(new Event('input'));
  document.getElementById('password').dispatchEvent(new Event('input'));
  showToast(`Credenciales de ${user.name} cargadas `, 'success');
}

// ---- Toggle password visibility ----
document.getElementById('togglePassword').addEventListener('click', () => {
  const input = document.getElementById('password');
  const icon  = document.getElementById('eyeIcon');
  if (input.type === 'password') {
    input.type = 'text';
    icon.textContent = '';
  } else {
    input.type = 'password';
    icon.textContent = '';
  }
});

// ---- Form validation helpers ----
function setError(fieldId, errorId, message) {
  document.getElementById(fieldId).style.borderColor = 'var(--danger)';
  document.getElementById(errorId).textContent = message;
  return false;
}
function clearError(fieldId, errorId) {
  document.getElementById(fieldId).style.borderColor = '';
  document.getElementById(errorId).textContent = '';
}

['email', 'password'].forEach(id => {
  document.getElementById(id).addEventListener('input', () => {
    clearError(id, id + 'Error');
  });
});

// ---- Find user in dynamic store + fallback to demo ----
function findUser(email, password) {
  // 1. Check dynamic data store (users created by admin)
  const raw = sessionStorage.getItem('marjin_data');
  if (raw) {
    try {
      const data = JSON.parse(raw);
      const found = (data.users || []).find(u =>
        u.email === email && u.password === password && u.active !== false
      );
      if (found) {
        return {
          id:       found.id,
          email:    found.email,
          name:     found.name,
          role:     found.role,
          redirect: found.role === 'admin' ? 'dashboard-admin.html' : 'dashboard-worker.html'
        };
      }
    } catch(e) {}
  }

  // 2. Fallback to hardcoded demo credentials
  return Object.values(DEMO_USERS).find(
    u => u.email === email && u.password === password
  ) || null;
}

// ---- Form submit ----
document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const email    = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const remember = document.getElementById('remember').checked;

  let valid = true;
  if (!email) {
    valid = setError('email', 'emailError', 'Por favor ingresa tu correo electrónico.');
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    valid = setError('email', 'emailError', 'El correo electrónico no es válido.');
  } else {
    clearError('email', 'emailError');
  }
  if (!password) {
    setError('password', 'passwordError', 'Por favor ingresa tu contraseña.');
    valid = false;
  } else {
    clearError('password', 'passwordError');
  }
  if (!valid) return;

  setLoginLoading(true);

  // ---- Intentar login con backend ----
  const BACKEND = 'http://localhost:3001';
  let loginOk = false;

  try {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 3000);

    const res = await fetch(`${BACKEND}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      signal: ctrl.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      // Guardar token JWT
      if (remember) localStorage.setItem('marjin_token', data.token);
      else          sessionStorage.setItem('marjin_token', data.token);

      // Guardar sesión de usuario
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem('marjin_user', JSON.stringify(data.user));

      loginOk = true;
      const redirect = data.user.role === 'admin' ? 'dashboard-admin.html' : 'dashboard-worker.html';
      showToast(`¡Bienvenida, ${data.user.name.split(' ')[0]}!`, 'success');
      await delay(700);
      window.location.href = redirect;
      return;

    } else {
      const err = await res.json();
      setLoginLoading(false);
      setError('password', 'passwordError', err.error || 'Correo o contraseña incorrectos.');
      shakeCard();
      return;
    }

  } catch (err) {
    // Backend no disponible - usar modo demo
    console.warn('[Login] Backend no disponible, usando modo demo.');
  }

  // ---- Fallback: demo credentials ----
  await delay(800);
  const match = findUser(email, password);
  if (!match) {
    setLoginLoading(false);
    setError('email', 'emailError', ' ');
    setError('password', 'passwordError', 'Correo o contraseña incorrectos. Inténtalo de nuevo.');
    shakeCard();
    return;
  }
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem('marjin_user', JSON.stringify({
    id: match.id || null, email: match.email, name: match.name, role: match.role
  }));
  showToast(`¡Bienvenida, ${match.name.split(' ')[0]}! (modo demo)`, 'success');
  await delay(700);
  window.location.href = match.redirect;
});


// ---- Loading state ----
function setLoginLoading(loading) {
  const btn     = document.getElementById('loginBtn');
  const text    = document.getElementById('loginBtnText');
  const spinner = document.getElementById('loginBtnSpinner');
  btn.disabled  = loading;
  text.style.display    = loading ? 'none' : 'inline';
  spinner.style.display = loading ? 'inline-block' : 'none';
}

// ---- Card shake animation on error ----
function shakeCard() {
  const card = document.querySelector('.login-card');
  card.style.animation = 'none';
  card.offsetHeight; // reflow
  card.style.animation = 'shake 0.4s ease';
}

const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20%  { transform: translateX(-6px); }
    40%  { transform: translateX(6px); }
    60%  { transform: translateX(-4px); }
    80%  { transform: translateX(4px); }
  }
`;
document.head.appendChild(shakeStyle);

// ---- Forgot password modal ----
document.getElementById('forgotBtn').addEventListener('click', () => {
  const emailVal = document.getElementById('email').value;
  document.getElementById('resetEmail').value = emailVal;
  openModal('forgotModal');
});

function sendReset() {
  const email = document.getElementById('resetEmail').value;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showToast('Por favor ingresa un correo válido.', 'error');
    return;
  }
  closeModal('forgotModal');
  showToast('Solicitud enviada a la administradora. ', 'success');
}

// ---- Modal helpers ----
function openModal(id) {
  document.getElementById(id).style.display = 'flex';
  document.body.style.overflow = 'hidden';
}
function closeModal(id) {
  document.getElementById(id).style.display = 'none';
  document.body.style.overflow = '';
}

// Close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal(overlay.id);
  });
});

// Close modal on Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay').forEach(m => {
      if (m.style.display === 'flex') closeModal(m.id);
    });
  }
});

// ---- Toast notifications ----
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icons = { success: '', error: '', info: '' };
  toast.innerHTML = `<span>${icons[type] || ''}</span><span>${message}</span>`;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 350);
  }, 3500);
}

// ---- Utility ----
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ---- Auto-fill from storage ----
window.addEventListener('DOMContentLoaded', () => {
  const stored = localStorage.getItem('marjin_user') || sessionStorage.getItem('marjin_user');
  if (stored) {
    const user = JSON.parse(stored);
    // Redirect if already logged in
    if (user.role === 'admin') window.location.href = 'dashboard-admin.html';
    else window.location.href = 'dashboard-worker.html';
  }
});
