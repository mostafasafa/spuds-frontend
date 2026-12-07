// Home / Menu page: browse the menu, filter by category, search, add to cart.

let currentUser = null;
let currentCategory = '';
let searchTimer = null;

const menuGrid = document.getElementById('menuGrid');
const searchInput = document.getElementById('menuSearch');
const categoryButtons = document.querySelectorAll('.category-btn');

async function loadMenu() {
  const params = new URLSearchParams();
  if (currentCategory) params.set('category', currentCategory);
  if (searchInput.value.trim()) params.set('search', searchInput.value.trim());

  try {
    const result = await apiRequest(`/menu?${params.toString()}`);

    if (!result.ok) {
      showAlert('menuAlert', result.data.message || 'Could not load the menu');
      return;
    }

    clearAlert('menuAlert');
    renderMenu(result.data.data);
  } catch (err) {
    showAlert('menuAlert', 'Cannot connect to server. Is the backend running?');
  }
}

function renderMenu(items) {
  if (items.length === 0) {
    menuGrid.innerHTML = '<p class="placeholder-text">No items match your search.</p>';
    return;
  }

  menuGrid.innerHTML = '';

  items.forEach((item, index) => {
    const col = document.createElement('div');
    col.className = 'col-sm-6 col-lg-4 col-xl-3';

    // Potatoes can be customised in the builder; other items go straight to the cart
    const isAdmin = currentUser && currentUser.ROLE === 'admin';
    const actions = isAdmin
      ? ''
      : item.CATEGORY === 'potato'
      ? `<a href="build.html?item=${item.ID}" class="btn btn-orange w-100 mb-2">Customise</a>
         <button class="btn btn-spuds w-100 add-btn">Add plain</button>`
      : `<button class="btn btn-spuds w-100 add-btn">Add to cart</button>`;

    col.innerHTML = `
      <div class="menu-card" style="animation-delay: ${index * 0.05}s">
        <img src="${esc(item.IMAGE_URL || 'images/spud.svg')}" alt="${esc(item.NAME)}">
        <div class="card-body">
          <span class="category-tag">${esc(item.CATEGORY)}</span>
          <h3>${esc(item.NAME)}</h3>
          <p>${esc(item.DESCRIPTION)}</p>
          <p class="price mt-auto">${money(item.PRICE)}</p>
          ${actions}
        </div>
      </div>`;

    const addButton = col.querySelector('.add-btn');
    if (addButton) addButton.addEventListener('click', () => addPlainItem(item));
    menuGrid.appendChild(col);
  });
}

function addPlainItem(item) {
  // Add to cart is a customer use case: guests are asked to log in first
  if (!currentUser) {
    window.location.href = 'login.html?next=index.html';
    return;
  }

  addToCart({
    menuItemId: item.ID,
    name: item.NAME,
    price: Number(item.PRICE),
    quantity: 1,
    toppingIds: [],
    toppingNames: [],
    toppingsPrice: 0
  });

  showToast(`${item.NAME} added to your cart`);
}

function selectCategory(category) {
  currentCategory = category;
  categoryButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.category === category);
  });
  loadMenu();
}

categoryButtons.forEach((btn) => {
  btn.addEventListener('click', () => selectCategory(btn.dataset.category));
});

// Search while typing, but wait 300 ms after the last key (fewer requests)
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadMenu, 300);
});

async function init() {
  currentUser = await loadNav();

  // Admins manage the menu from the dashboard, so they do not need cart buttons
  if (currentUser && currentUser.ROLE === 'admin') {
    document.querySelector('.hero-btn').href = 'admin.html';
    document.querySelector('.hero-btn').textContent = 'Open dashboard';
  }

  // Preference cookie: open the menu on the category the user chose last time
  try {
    const pref = await apiRequest('/menu/preference');
    if (pref.ok && pref.data.category) {
      selectCategory(pref.data.category);
      return;
    }
  } catch (err) {
    // no preference, show everything
  }

  loadMenu();
}

init();
