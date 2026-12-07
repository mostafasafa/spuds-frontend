// The cart is kept in the browser (localStorage) until the order is placed,
// so it survives a page refresh or a login redirect.
// Prices here are only for display: the server recalculates every price.

const CART_KEY = 'spudsCart';

function getCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (err) {
    return [];
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch (err) {
    // storage full or blocked: the cart only lives for this page
  }
  updateCartBadge();
}

// The same item with the same toppings is one line with a bigger quantity
function makeLineKey(menuItemId, toppingIds) {
  return `${menuItemId}-${[...toppingIds].sort((a, b) => a - b).join('.')}`;
}

// line = { menuItemId, name, price, quantity, toppingIds, toppingNames, toppingsPrice }
function addToCart(line) {
  const cart = getCart();
  const key = makeLineKey(line.menuItemId, line.toppingIds);
  const existing = cart.find((item) => item.key === key);

  if (existing) {
    existing.quantity = Math.min(10, existing.quantity + line.quantity);
  } else {
    cart.push({ ...line, key });
  }

  saveCart(cart);
}

function updateQuantity(key, quantity) {
  const cart = getCart();
  const line = cart.find((item) => item.key === key);
  if (line) {
    line.quantity = Math.max(1, Math.min(10, quantity));
    saveCart(cart);
  }
}

function removeFromCart(key) {
  saveCart(getCart().filter((item) => item.key !== key));
}

function clearCart() {
  saveCart([]);
}

function cartCount() {
  return getCart().reduce((total, item) => total + item.quantity, 0);
}

function cartTotal() {
  return getCart().reduce(
    (total, item) => total + (item.price + item.toppingsPrice) * item.quantity,
    0
  );
}

function updateCartBadge() {
  const badge = document.getElementById('cartBadge');
  if (badge) badge.textContent = cartCount();
}
