// Order confirmation and live tracking.
// The status is loaded once with fetch (HTTP), then kept up to date with a
// WebSocket: the server pushes a message when the admin changes the status.

const STEPS = ['Received', 'Preparing', 'Ready', 'Completed'];
let orderId = null;
let socket = null;

function showStatus(status) {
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

// WebSocket (wss://): opened with the same HttpOnly cookie, checked by the server
function connectLiveUpdates() {
  socket = new WebSocket(WS_URL);

  socket.addEventListener('open', () => setLive(true, 'Live updates on'));

  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);

    if (message.type === 'orderStatus' && message.orderId === orderId) {
      showStatus(message.status);
      showToast(`Your order is now: ${message.status}`);
    }
  });

  // If the connection drops, try again after 5 seconds
  socket.addEventListener('close', () => {
    setLive(false, 'Live updates off, reconnecting...');
    setTimeout(connectLiveUpdates, 5000);
  });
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

    connectLiveUpdates();
  } catch (err) {
    showAlert('orderAlert', 'Cannot connect to server. Is the backend running?');
  }
}

init();
