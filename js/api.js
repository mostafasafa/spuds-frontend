// API service: every page talks to the backend through these functions,
// so fetch options (JSON + cookies) are written in one place (Lab 11 / Lecture 10).

async function apiRequest(path, method = 'GET', body) {
  const options = {
    method,
    credentials: 'include', // send the HttpOnly login cookie
    headers: {}
  };

  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const res = await fetch(`${API}${path}`, options);
  const data = await res.json().catch(() => ({}));

  return { ok: res.ok, status: res.status, data };
}

// Returns the logged-in user, or null for a guest
async function getCurrentUser() {
  try {
    const result = await apiRequest('/auth/me');
    return result.ok ? result.data.user : null;
  } catch (err) {
    return null;
  }
}

// Protects a page: sends guests to login (and back here afterwards).
// If a role is given, users with another role are sent to their own home page.
async function requireLogin(user, role) {
  if (!user) {
    const here = window.location.pathname.split('/').pop() + window.location.search;
    window.location.href = `login.html?next=${encodeURIComponent(here)}`;
    return false;
  }

  if (role && user.ROLE !== role) {
    window.location.href = user.ROLE === 'admin' ? 'admin.html' : 'index.html';
    return false;
  }

  return true;
}

// Shows a Bootstrap alert inside the element with this id
function showAlert(elementId, text, type = 'danger') {
  const box = document.getElementById(elementId);
  if (!box) return;
  box.innerHTML = `<div class="alert alert-${type} fade-in" role="alert">${esc(text)}</div>`;
}

function clearAlert(elementId) {
  const box = document.getElementById(elementId);
  if (box) box.innerHTML = '';
}

// Small pop-up message in the corner (animated with CSS keyframes)
function showToast(text) {
  let holder = document.getElementById('toastHolder');
  if (!holder) {
    holder = document.createElement('div');
    holder.id = 'toastHolder';
    document.body.appendChild(holder);
  }

  const toast = document.createElement('div');
  toast.className = 'spuds-toast';
  toast.textContent = text;
  holder.appendChild(toast);

  setTimeout(() => toast.remove(), 3500);
}
