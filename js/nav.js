// Builds the navigation bar for guests, customers and admins,
// and returns the logged-in user so each page only calls /auth/me once.

async function loadNav() {
  const user = await getCurrentUser();
  const nav = document.getElementById('mainNav');
  const page = window.location.pathname.split('/').pop() || 'index.html';

  const link = (href, text) =>
    `<li class="nav-item"><a class="nav-link ${page === href ? 'active' : ''}" href="${href}">${text}</a></li>`;

  let links = link('index.html', 'Menu');

  if (!user) {
    links += link('build.html', 'Build your spud');
    links += link('login.html', 'Login');
    links += link('signup.html', 'Sign Up');
  } else if (user.ROLE === 'admin') {
    links += link('admin.html', 'Dashboard');
  } else {
    links += link('build.html', 'Build your spud');
    links += link('orders.html', 'My Orders');
    links += link('profile.html', 'Profile');
    links += `<li class="nav-item"><a class="nav-link ${page === 'cart.html' ? 'active' : ''}" href="cart.html">
                Cart <span class="badge rounded-pill cart-badge" id="cartBadge">0</span></a></li>`;
  }

  if (user) {
    links += `<li class="nav-item"><button class="btn btn-sm btn-outline-light ms-lg-2" id="logoutBtn">Logout</button></li>`;
  }

  nav.innerHTML = `
    <div class="container">
      <a class="navbar-brand" href="index.html">Sp<span>uds</span></a>
      <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navLinks"
              aria-controls="navLinks" aria-expanded="false" aria-label="Toggle navigation">
        <span class="navbar-toggler-icon"></span>
      </button>
      <div class="collapse navbar-collapse" id="navLinks">
        <ul class="navbar-nav ms-auto align-items-lg-center gap-lg-2">${links}</ul>
      </div>
    </div>`;

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await apiRequest('/auth/logout', 'POST');
      clearCart();
      window.location.href = 'login.html';
    });
  }

  updateCartBadge();
  return user;
}
