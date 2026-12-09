// Order confirmation and tracking.
// The order is loaded with fetch (HTTP GET), then the page asks the server for the
// latest status again every 5 seconds (polling with setTimeout), so the tracker
// moves on by itself when the admin changes the status.

const STEPS = ['Received', 'Preparing', 'Ready', 'Completed'];
const REFRESH_MS = 5000; // 5 seconds
let orderId = null;
let currentStatus = null;

function showStatus(status) {
  currentStatus = status;
  const badge = document.getElementById('statusBadge');
  badge.textContent = status;
  badge.className = `status-badge status-${status}`;

  const currentIndex = STEPS.indexOf(status);

  document.querySelectorAll('.tracker-step').forEach((step, index) => {
    step.classList.toggle('done', currentIndex >= 0 && index < currentIndex);
    step.classList.toggle('current', index === currentIndex && status !== 'Completed');
    if (status === 'Completed') step.classList.add('done');
  });

  // A cancelled order has no current step
  document.getElementById('tracker').style.opacity = status === 'Cancelled' ? '0.4' : '1';
}

function showOrder(order) {
  orderId = order.id;
  document.getElementById('orderTitle').textContent = `Order #${order.id}`;
  document.getElementById('orderDate').textContent = new Date(order.createdAt).toLocaleString();
  document.getElementById('orderType').textContent = order.orderType === 'delivery' ? 'Delivery' : 'Pickup';
  document.getElementById('orderAddress').textContent = order.deliveryAddress || '';
  document.getElementById('orderAddressRow').hidden = order.orderType !== 'delivery';
  document.getElementById('orderTotal').textContent = money(order.total);

  document.getElementById('orderItems').innerHTML = order.items.map((item) => {
    const toppingsPrice = item.toppings.reduce((sum, t) => sum + t.price, 0);
    const toppingText = item.toppings.length
      ? `<div class="small text-muted">${esc(item.toppings.map((t) => t.name).join(', '))}</div>`
      : '';
    return `
      <li class="list-group-item d-flex justify-content-between">
        <div>${item.quantity} &times; ${esc(item.name)}${toppingText}</div>
        <span>${money((item.unitPrice + toppingsPrice) * item.quantity)}</span>
      </li>`;
  }).join('');

  showStatus(order.status);
  document.getElementById('orderCard').hidden = false;
}

function setLive(isOn, text) {
  document.getElementById('liveDot').classList.toggle('on', isOn);
  document.getElementById('liveText').textContent = text;
}

// Polling: ask the server for this order again, and update the page if the status changed.
// It stops once the order is Completed or Cancelled, because the status cannot change any more.
async function refreshStatus() {
  try {
    const result = await apiRequest(`/orders/${orderId}`);

    if (result.status === 401) {
      // Session expired
      window.location.href = `login.html?next=${encodeURIComponent('order.html?id=' + orderId)}`;
      return;
    }

    if (result.ok && result.data.data.status !== currentStatus) {
      showStatus(result.data.data.status);
      showToast(`Your order is now: ${currentStatus}`);
    }

    setLive(true, 'Auto-refresh every 5 seconds');
  } catch (err) {
    setLive(false, 'Cannot reach the server, retrying...');
  }

  if (currentStatus === 'Completed' || currentStatus === 'Cancelled') {
    setLive(false, 'Order finished');
    return;
  }

  setTimeout(refreshStatus, REFRESH_MS);
}

async function init() {
  const user = await loadNav();
  if (!(await requireLogin(user))) return;

  if (user.ROLE === 'admin') {
    document.getElementById('backLink').href = 'admin.html';
    document.getElementById('backLink').innerHTML = '&larr; Dashboard';
  }

  const params = new URLSearchParams(window.location.search);
  // order.html?id=5, or the last order saved in the lastOrderId cookie
  const path = params.get('id') ? `/orders/${encodeURIComponent(params.get('id'))}` : '/orders/last';

  try {
    const result = await apiRequest(path);

    if (!result.ok) {
      // 403 = someone else's order, 404 = no such order
      showAlert('orderAlert', result.data.message || 'Order not found');
      setLive(false, '');
      return;
    }

    showOrder(result.data.data);

    if (params.get('new')) {
      showAlert('orderAlert', `Thank you! Your order #${orderId} has been placed.`, 'success');
    }

    if (currentStatus === 'Completed' || currentStatus === 'Cancelled') {
      setLive(false, 'Order finished');
    } else {
      setLive(true, 'Auto-refresh every 5 seconds');
      setTimeout(refreshStatus, REFRESH_MS);
    }
  } catch (err) {
    showAlert('orderAlert', 'Cannot connect to server. Is the backend running?');
  }
}

init();
