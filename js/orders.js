// My Orders: the customer's order history

async function init() {
  const user = await loadNav();
  if (!(await requireLogin(user, 'customer'))) return;

  const body = document.getElementById('ordersBody');

  try {
    const result = await apiRequest('/orders/my');

    if (!result.ok) {
      showAlert('ordersAlert', result.data.message || 'Could not load your orders');
      return;
    }

    const orders = result.data.data;

    if (orders.length === 0) {
      body.innerHTML = `<tr><td colspan="7" class="placeholder-text">
        You have no orders yet. <a href="index.html">Order something tasty</a>.</td></tr>`;
      return;
    }

    body.innerHTML = orders.map((order) => `
      <tr class="fade-in">
        <td>#${order.ID}</td>
        <td>${esc(new Date(order.CREATED_AT).toLocaleString())}</td>
        <td class="text-capitalize">${esc(order.ORDER_TYPE)}</td>
        <td>${Number(order.ITEM_COUNT)}</td>
        <td>${money(order.TOTAL)}</td>
        <td><span class="status-badge status-${esc(order.STATUS)}">${esc(order.STATUS)}</span></td>
        <td><a href="order.html?id=${order.ID}" class="btn btn-sm btn-spuds">Track</a></td>
      </tr>`).join('');
  } catch (err) {
    showAlert('ordersAlert', 'Cannot connect to server. Is the backend running?');
  }
}

init();
