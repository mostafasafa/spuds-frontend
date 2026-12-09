// Cart & Checkout: edit the cart, choose pickup or delivery, place the order.

const cartLines = document.getElementById('cartLines');
const placeOrderBtn = document.getElementById('placeOrderBtn');
const addressGroup = document.getElementById('addressGroup');
const addressInput = document.getElementById('deliveryAddress');

function renderCart() {
  const cart = getCart();

  if (cart.length === 0) {
    cartLines.innerHTML = `
      <div class="placeholder-text">
        <p>Your cart is empty.</p>
        <a href="index.html" class="btn btn-orange">Browse the menu</a>
      </div>`;
    placeOrderBtn.disabled = true;
    document.getElementById('cartTotal').textContent = money(0);
    return;
  }

  cartLines.innerHTML = cart.map((line) => `
    <div class="cart-line" data-key="${esc(line.key)}">
      <div class="d-flex justify-content-between flex-wrap gap-2">
        <div>
          <strong>${esc(line.name)}</strong>
          <div class="small text-muted">${line.toppingNames.length ? 'Toppings: ' + esc(line.toppingNames.join(', ')) : 'No extra toppings'}</div>
        </div>
        <span class="price fs-6">${money((line.price + line.toppingsPrice) * line.quantity)}</span>
      </div>
      <div class="d-flex align-items-center gap-2 mt-2">
        <button class="btn btn-outline-secondary qty-btn" data-action="minus" aria-label="Decrease quantity">-</button>
        <span class="fw-bold">${line.quantity}</span>
        <button class="btn btn-outline-secondary qty-btn" data-action="plus" aria-label="Increase quantity">+</button>
        <button class="btn btn-link text-danger ms-auto" data-action="remove">Remove</button>
      </div>
    </div>`).join('');

  document.getElementById('cartTotal').textContent = money(cartTotal());
  placeOrderBtn.disabled = false;
}

// One listener for all buttons in the cart (event delegation)
cartLines.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-action]');
  if (!button) return;

  const key = button.closest('.cart-line').dataset.key;
  const line = getCart().find((item) => item.key === key);
  if (!line) return;

  if (button.dataset.action === 'plus') updateQuantity(key, line.quantity + 1);
  if (button.dataset.action === 'minus') updateQuantity(key, line.quantity - 1);
  if (button.dataset.action === 'remove') removeFromCart(key);

  renderCart();
});

function getOrderType() {
  return document.querySelector('input[name="orderType"]:checked').value;
}

// The address box is only shown for delivery
document.querySelectorAll('input[name="orderType"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    addressGroup.classList.toggle('d-none', getOrderType() !== 'delivery');
  });
});

document.getElementById('checkoutForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert('cartAlert');

  const cart = getCart();
  const orderType = getOrderType();
  const deliveryAddress = addressInput.value.trim();
  const addressErr = document.getElementById('addressErr');

  if (cart.length === 0) {
    showAlert('cartAlert', 'Your cart is empty');
    return;
  }

  if (orderType === 'delivery' && deliveryAddress.length < 5) {
    addressErr.innerText = 'Please enter your delivery address';
    return;
  } else addressErr.innerText = '';

  placeOrderBtn.disabled = true;

  try {
    // Prices are NOT sent: the server calculates them from the database
    const result = await apiRequest('/orders', 'POST', {
      orderType,
      deliveryAddress,
      items: cart.map((line) => ({
        menuItemId: line.menuItemId,
        quantity: line.quantity,
        toppingIds: line.toppingIds
      }))
    });

    if (result.status === 401) {
      // Session expired: the cart stays in the browser, log in and come back
      window.location.href = 'login.html?next=cart.html';
      return;
    }

    if (!result.ok) {
      showAlert('cartAlert', result.data.message || 'Could not place order');
      placeOrderBtn.disabled = false;
      return;
    }

    clearCart();
    window.location.href = `order.html?id=${result.data.data.id}&new=1`;
  } catch (err) {
    showAlert('cartAlert', 'Cannot connect to server. Your cart is saved, please try again.');
    placeOrderBtn.disabled = false;
  }
});

async function init() {
  const user = await loadNav();
  if (!(await requireLogin(user, 'customer'))) return;

  renderCart();

  // Fill in the saved address and the preferred order type (preference cookie)
  try {
    const [profile, prefs] = await Promise.all([
      apiRequest('/users/me'),
      apiRequest('/orders/preferences')
    ]);

    if (profile.ok && profile.data.data.ADDRESS) {
      addressInput.value = profile.data.data.ADDRESS;
    }

    if (prefs.ok && prefs.data.orderType === 'delivery') {
      document.getElementById('typeDelivery').checked = true;
      addressGroup.classList.remove('d-none');
    }
  } catch (err) {
    // not important: the user can type the details
  }
}

init();
