// Profile: update name, phone and delivery address

const nameInput = document.getElementById('profileName');
const phoneInput = document.getElementById('profilePhone');
const addressInput = document.getElementById('profileAddress');

document.getElementById('profileForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert('profileAlert');

  const username = nameInput.value.trim();
  const phone = phoneInput.value.trim();
  const address = addressInput.value.trim();

  const nameErr = document.getElementById('profileNameErr');
  const phoneErr = document.getElementById('profilePhoneErr');
  let valid = true;

  if (username.length < 2) {
    nameErr.innerText = 'Name too short';
    valid = false;
  } else nameErr.innerText = '';

  if (phone && !/^[0-9+\-\s]{7,20}$/.test(phone)) {
    phoneErr.innerText = 'Phone must be 7 to 20 digits';
    valid = false;
  } else phoneErr.innerText = '';

  if (!valid) return;

  const result = await apiRequest('/users/me', 'PUT', { username, phone, address });

  if (result.ok) {
    showAlert('profileAlert', 'Profile updated successfully', 'success');
  } else if (result.status === 401) {
    window.location.href = 'login.html?next=profile.html';
  } else {
    showAlert('profileAlert', result.data.message || 'Could not update profile');
  }
});

async function init() {
  const user = await loadNav();
  if (!(await requireLogin(user, 'customer'))) return;

  const result = await apiRequest('/users/me');
  if (!result.ok) {
    showAlert('profileAlert', 'Could not load your profile');
    return;
  }

  const profile = result.data.data;
  document.getElementById('profileEmail').value = profile.EMAIL;
  nameInput.value = profile.USERNAME;
  phoneInput.value = profile.PHONE || '';
  addressInput.value = profile.ADDRESS || '';
}

init();
