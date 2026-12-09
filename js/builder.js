// Build your own potato: choose a base and toppings, the price updates live.

let potatoes = [];
let toppings = [];

const baseOptions = document.getElementById('baseOptions');
const toppingOptions = document.getElementById('toppingOptions');
const quantityInput = document.getElementById('buildQuantity');
const priceText = document.getElementById('buildPrice');
const addBtn = document.getElementById('addBuildBtn');

function renderOptions(preselectedId) {
  baseOptions.innerHTML = potatoes.map((p) => `
    <div class="col-sm-6">
      <label class="option-card">
        <input type="radio" name="base" value="${p.ID}" ${p.ID === preselectedId ? 'checked' : ''}>
        <strong>${esc(p.NAME)}</strong>
        <span class="float-end price fs-6">${money(p.PRICE)}</span>
        <div class="small text-muted mt-1">${esc(p.DESCRIPTION)}</div>
      </label>
    </div>`).join('');

  toppingOptions.innerHTML = toppings.map((t) => `
    <div class="col-6 col-md-4">
      <label class="option-card">
        <input type="checkbox" name="topping" value="${t.ID}">
        ${esc(t.NAME)}
        <div class="small text-muted">+ ${money(t.PRICE)}</div>
      </label>
    </div>`).join('');

  // Every change recalculates the summary
  document.querySelectorAll('input[name="base"], input[name="topping"]').forEach((input) => {
    input.addEventListener('change', updateSummary);
  });
}

// Reads the current choices from the form
function getSelection() {
  const baseInput = document.querySelector('input[name="base"]:checked');
  const base = baseInput ? potatoes.find((p) => p.ID === Number(baseInput.value)) : null;

  const chosenToppings = [...document.querySelectorAll('input[name="topping"]:checked')]
    .map((input) => toppings.find((t) => t.ID === Number(input.value)));

  const quantity = Number(quantityInput.value);

  return { base, chosenToppings, quantity };
}

function updateSummary() {
  const { base, chosenToppings, quantity } = getSelection();
  const quantityErr = document.getElementById('quantityErr');

  document.getElementById('summaryBase').textContent = base ? base.NAME : 'No potato selected';
  document.getElementById('summaryToppings').innerHTML = chosenToppings
    .map((t) => `<li>${esc(t.NAME)} (+${money(t.PRICE)})</li>`).join('');

  let validQuantity = true;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    quantityErr.innerText = 'Quantity must be between 1 and 10';
    validQuantity = false;
  } else quantityErr.innerText = '';

  if (chosenToppings.length > 10) {
    quantityErr.innerText = 'You can choose up to 10 toppings';
    validQuantity = false;
  }

  const toppingsPrice = chosenToppings.reduce((sum, t) => sum + Number(t.PRICE), 0);
  const total = base && validQuantity ? (Number(base.PRICE) + toppingsPrice) * quantity : 0;

  priceText.textContent = money(total);

  // Restart the "pop" animation: remove the class, force a reflow, add it again
  priceText.classList.remove('price-pop');
  void priceText.offsetWidth;
  priceText.classList.add('price-pop');

  addBtn.disabled = !base || !validQuantity;
}

quantityInput.addEventListener('input', updateSummary);

addBtn.addEventListener('click', () => {
  const { base, chosenToppings, quantity } = getSelection();
  if (!base) return;

  addToCart({
    menuItemId: base.ID,
    name: base.NAME,
    price: Number(base.PRICE),
    quantity,
    toppingIds: chosenToppings.map((t) => t.ID),
    toppingNames: chosenToppings.map((t) => t.NAME),
    toppingsPrice: chosenToppings.reduce((sum, t) => sum + Number(t.PRICE), 0)
  });

  showToast(`${base.NAME} added to your cart`);
});

async function init() {
  const user = await loadNav();
  if (!(await requireLogin(user, 'customer'))) return;

  try {
    // Both requests run at the same time
    const [menuResult, toppingResult] = await Promise.all([
      apiRequest('/menu?category=potato'),
      apiRequest('/toppings')
    ]);

    if (!menuResult.ok || !toppingResult.ok) {
      showAlert('buildAlert', 'Could not load the builder. Please try again.');
      return;
    }

    potatoes = menuResult.data.data;
    toppings = toppingResult.data.data;

    // build.html?item=2 opens with that potato selected
    const preselectedId = Number(new URLSearchParams(window.location.search).get('item'));
    renderOptions(preselectedId);
    updateSummary();
  } catch (err) {
    showAlert('buildAlert', 'Cannot connect to server. Is the backend running?');
  }
}

init();
