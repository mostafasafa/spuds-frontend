// Admin dashboard: manage orders, menu items, toppings and users.
// Every action is also checked by the server (verifyToken + verifyRole('admin')):
// hiding this page from customers is only for convenience, not for security.

let currentAdmin = null;
let menuItems = [];
let toppingList = [];

// Same status flow as the backend (utils/orderStatus.js)
const NEXT_STATUSES = {
  Received: ['Preparing', 'Cancelled'],
  Preparing: ['Ready', 'Cancelled'],
  Ready: ['Completed'],
  Completed: [],
  Cancelled: []
};

// Sends the admin to login if the session expired
function handleAuthError(result) {
  if (result.status === 401) {
    window.location.href = 'login.html?next=admin.html';
    return true;
  }
  return false;
}

/* ---------- Orders ---------- */

// Remembered from the last load, so the auto-refresh only redraws the table when
// something changed (otherwise the admin's choice in a status dropdown would be reset)
let lastOrdersKey = '';
let newestOrderId = 0;

async function loadOrders(fromAutoRefresh = false) {
  const status = document.getElementById('statusFilter').value;
  const result = await apiRequest(`/orders${status ? `?status=${encodeURIComponent(status)}` : ''}`);
  if (handleAuthError(result)) return;

  const body = document.getElementById('ordersBody');

  if (!result.ok) {
    showAlert('adminAlert', result.data.message || 'Could not load orders');
    return;
  }

  const orders = result.data.data;

  // e.g. "3:Received,2:Preparing,1:Completed"
  const ordersKey = orders.map((order) => `${order.ID}:${order.STATUS}`).join(',');
  if (fromAutoRefresh && ordersKey === lastOrdersKey) return; // nothing changed
  lastOrdersKey = ordersKey;

  // The highest ID is the newest order. A higher ID than last time = a new order arrived.
  let highestId = 0;
  for (const order of orders) {
    if (order.ID > highestId) highestId = order.ID;
  }

  let highlightId = null;
  if (fromAutoRefresh && highestId > newestOrderId) {
    highlightId = highestId;
    showToast(`New order #${highestId} received`);
  }
  if (highestId > newestOrderId) newestOrderId = highestId;

  if (orders.length === 0) {
    body.innerHTML = '<tr><td colspan="7" class="placeholder-text">No orders.</td></tr>';
    return;
  }

  body.innerHTML = orders.map((order) => {
    const options = NEXT_STATUSES[order.STATUS]
      .map((next) => `<option value="${next}">${next}</option>`).join('');

    const updateCell = options
      ? `<div class="d-flex gap-1">
           <select class="form-select form-select-sm status-select">${options}</select>
           <button class="btn btn-sm btn-spuds update-status" data-id="${order.ID}">Save</button>
         </div>`
      : '<span class="text-muted small">Final</span>';

    const customer = order.USERNAME
      ? `${esc(order.USERNAME)}${order.PHONE ? `<div class="small text-muted">${esc(order.PHONE)}</div>` : ''}`
      : '<span class="text-muted">Deleted user</span>';

    const type = order.ORDER_TYPE === 'delivery'
      ? `Delivery<div class="small text-muted">${esc(order.DELIVERY_ADDRESS)}</div>`
      : 'Pickup';

    return `
      <tr class="${order.ID === highlightId ? 'row-new' : ''}">
        <td><a href="order.html?id=${order.ID}">#${order.ID}</a></td>
        <td>${customer}</td>
        <td>${type}</td>
        <td>${money(order.TOTAL)}</td>
        <td>${esc(new Date(order.CREATED_AT).toLocaleString())}</td>
        <td><span class="status-badge status-${esc(order.STATUS)}">${esc(order.STATUS)}</span></td>
        <td>${updateCell}</td>
      </tr>`;
  }).join('');
}

document.getElementById('statusFilter').addEventListener('change', () => loadOrders());

document.getElementById('ordersBody').addEventListener('click', async (e) => {
  const button = e.target.closest('.update-status');
  if (!button) return;

  const status = button.parentElement.querySelector('.status-select').value;
  const result = await apiRequest(`/orders/${button.dataset.id}/status`, 'PATCH', { status });
  if (handleAuthError(result)) return;

  if (result.ok) {
    showToast(`Order #${button.dataset.id} is now ${status}`);
    loadOrders();
  } else {
    showAlert('adminAlert', result.data.message || 'Could not update the status');
  }
});

/* ---------- Menu ---------- */

async function loadMenuItems() {
  const result = await apiRequest('/menu/all');
  if (handleAuthError(result) || !result.ok) return;

  menuItems = result.data.data;
  document.getElementById('menuBody').innerHTML = menuItems.map((item) => `
    <tr>
      <td>${esc(item.NAME)}</td>
      <td class="text-capitalize">${esc(item.CATEGORY)}</td>
      <td>${money(item.PRICE)}</td>
      <td>${item.IS_AVAILABLE ? 'Yes' : '<span class="text-muted">Hidden</span>'}</td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-outline-primary" data-edit-menu="${item.ID}">Edit</button>
        <button class="btn btn-sm btn-outline-danger" data-delete-menu="${item.ID}">Delete</button>
      </td>
    </tr>`).join('');
}

function resetMenuForm() {
  document.getElementById('menuForm').reset();
  document.getElementById('menuId').value = '';
  document.getElementById('menuAvailable').checked = true;
  document.getElementById('menuFormTitle').textContent = 'Add menu item';
}

document.getElementById('menuCancel').addEventListener('click', resetMenuForm);

document.getElementById('menuBody').addEventListener('click', async (e) => {
  const editId = Number(e.target.dataset.editMenu);
  const deleteId = Number(e.target.dataset.deleteMenu);

  if (editId) {
    const item = menuItems.find((m) => m.ID === editId);
    document.getElementById('menuId').value = item.ID;
    document.getElementById('menuName').value = item.NAME;
    document.getElementById('menuDescription').value = item.DESCRIPTION || '';
    document.getElementById('menuPrice').value = Number(item.PRICE);
    document.getElementById('menuCategory').value = item.CATEGORY;
    document.getElementById('menuImage').value = item.IMAGE_URL || '';
    document.getElementById('menuAvailable').checked = Boolean(item.IS_AVAILABLE);
    document.getElementById('menuFormTitle').textContent = `Edit ${item.NAME}`;
  }

  if (deleteId && window.confirm('Delete this menu item?')) {
    const result = await apiRequest(`/menu/${deleteId}`, 'DELETE');
    if (handleAuthError(result)) return;
    showToast(result.data.message || 'Done');
    loadMenuItems();
  }
});

document.getElementById('menuForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = document.getElementById('menuId').value;
  const name = document.getElementById('menuName').value.trim();
  const price = Number(document.getElementById('menuPrice').value);
  const nameErr = document.getElementById('menuNameErr');
  const priceErr = document.getElementById('menuPriceErr');
  let valid = true;

  // Required fields are checked before sending (use case 2, extension 3a)
  if (name.length < 2) {
    nameErr.innerText = 'Name must be at least 2 characters';
    valid = false;
  } else nameErr.innerText = '';

  if (!(price > 0)) {
    priceErr.innerText = 'Price must be a positive number';
    valid = false;
  } else priceErr.innerText = '';

  if (!valid) return;

  const body = {
    name,
    description: document.getElementById('menuDescription').value.trim(),
    price,
    category: document.getElementById('menuCategory').value,
    imageUrl: document.getElementById('menuImage').value.trim(),
    isAvailable: document.getElementById('menuAvailable').checked
  };

  const result = id
    ? await apiRequest(`/menu/${id}`, 'PUT', body)
    : await apiRequest('/menu', 'POST', body);
  if (handleAuthError(result)) return;

  if (result.ok) {
    showToast(result.data.message);
    clearAlert('adminAlert');
    resetMenuForm();
    loadMenuItems();
  } else {
    // 400 invalid data, 403 not admin, 409 duplicate name
    showAlert('adminAlert', result.data.message || 'Could not save the item');
  }
});

/* ---------- Toppings ---------- */

async function loadToppings() {
  const result = await apiRequest('/toppings/all');
  if (handleAuthError(result) || !result.ok) return;

  toppingList = result.data.data;
  document.getElementById('toppingsBody').innerHTML = toppingList.map((t) => `
    <tr>
      <td>${esc(t.NAME)}</td>
      <td>${money(t.PRICE)}</td>
      <td>${t.IS_AVAILABLE ? 'Yes' : '<span class="text-muted">Hidden</span>'}</td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-outline-primary" data-edit-topping="${t.ID}">Edit</button>
        <button class="btn btn-sm btn-outline-danger" data-delete-topping="${t.ID}">Delete</button>
      </td>
    </tr>`).join('');
}

function resetToppingForm() {
  document.getElementById('toppingForm').reset();
  document.getElementById('toppingId').value = '';
  document.getElementById('toppingAvailable').checked = true;
  document.getElementById('toppingFormTitle').textContent = 'Add topping';
}

document.getElementById('toppingCancel').addEventListener('click', resetToppingForm);

document.getElementById('toppingsBody').addEventListener('click', async (e) => {
  const editId = Number(e.target.dataset.editTopping);
  const deleteId = Number(e.target.dataset.deleteTopping);

  if (editId) {
    const topping = toppingList.find((t) => t.ID === editId);
    document.getElementById('toppingId').value = topping.ID;
    document.getElementById('toppingName').value = topping.NAME;
    document.getElementById('toppingPrice').value = Number(topping.PRICE);
    document.getElementById('toppingAvailable').checked = Boolean(topping.IS_AVAILABLE);
    document.getElementById('toppingFormTitle').textContent = `Edit ${topping.NAME}`;
  }

  if (deleteId && window.confirm('Delete this topping?')) {
    const result = await apiRequest(`/toppings/${deleteId}`, 'DELETE');
    if (handleAuthError(result)) return;
    showToast(result.data.message || 'Done');
    loadToppings();
  }
});

document.getElementById('toppingForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = document.getElementById('toppingId').value;
  const name = document.getElementById('toppingName').value.trim();
  const priceValue = document.getElementById('toppingPrice').value;
  const price = Number(priceValue);
  const nameErr = document.getElementById('toppingNameErr');
  const priceErr = document.getElementById('toppingPriceErr');
  let valid = true;

  if (name.length < 2) {
    nameErr.innerText = 'Name must be at least 2 characters';
    valid = false;
  } else nameErr.innerText = '';

  if (priceValue === '' || !(price >= 0)) {
    priceErr.innerText = 'Price must be zero or more';
    valid = false;
  } else priceErr.innerText = '';

  if (!valid) return;

  const body = { name, price, isAvailable: document.getElementById('toppingAvailable').checked };

  const result = id
    ? await apiRequest(`/toppings/${id}`, 'PUT', body)
    : await apiRequest('/toppings', 'POST', body);
  if (handleAuthError(result)) return;

  if (result.ok) {
    showToast(result.data.message);
    clearAlert('adminAlert');
    resetToppingForm();
    loadToppings();
  } else {
    showAlert('adminAlert', result.data.message || 'Could not save the topping');
  }
});

/* ---------- Users ---------- */

async function loadUsers() {
  const result = await apiRequest('/users');
  if (handleAuthError(result) || !result.ok) return;

  document.getElementById('usersBody').innerHTML = result.data.data.map((u) => `
    <tr>
      <td>${u.ID}</td>
      <td>${esc(u.USERNAME)}</td>
      <td>${esc(u.EMAIL)}</td>
      <td>${esc(u.PHONE || '-')}</td>
      <td class="text-capitalize">${esc(u.ROLE)}</td>
      <td>${esc(new Date(u.CREATED_AT).toLocaleDateString())}</td>
      <td class="text-end">
        ${u.ID === currentAdmin.ID ? '' : `<button class="btn btn-sm btn-outline-danger" data-delete-user="${u.ID}">Delete</button>`}
      </td>
    </tr>`).join('');
}

document.getElementById('usersBody').addEventListener('click', async (e) => {
  const deleteId = Number(e.target.dataset.deleteUser);

  if (deleteId && window.confirm('Delete this user? Their past orders are kept.')) {
    const result = await apiRequest(`/users/${deleteId}`, 'DELETE');
    if (handleAuthError(result)) return;

    if (result.ok) {
      showToast('User deleted');
      loadUsers();
    } else {
      showAlert('adminAlert', result.data.message || 'Could not delete the user');
    }
  }
});

/* ---------- Auto-refresh (polling) ---------- */

const REFRESH_MS = 5000; // 5 seconds

function setLive(isOn, text) {
  document.getElementById('liveDot').classList.toggle('on', isOn);
  document.getElementById('liveText').textContent = text;
}

// Every 5 seconds, ask the server for the order list again (HTTP GET),
// so new orders and status changes appear without pressing refresh
async function autoRefreshOrders() {
  try {
    await loadOrders(true);
    setLive(true, 'Auto-refresh every 5 seconds');
  } catch (err) {
    setLive(false, 'Cannot reach the server, retrying...');
  }

  setTimeout(autoRefreshOrders, REFRESH_MS);
}

async function init() {
  currentAdmin = await loadNav();
  if (!(await requireLogin(currentAdmin, 'admin'))) return;

  try {
    await Promise.all([loadOrders(), loadMenuItems(), loadToppings(), loadUsers()]);
    setLive(true, 'Auto-refresh every 5 seconds');
    setTimeout(autoRefreshOrders, REFRESH_MS);
  } catch (err) {
    showAlert('adminAlert', 'Cannot connect to server. Is the backend running?');
  }
}

init();
