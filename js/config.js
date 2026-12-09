// The frontend is served by the backend's HTTPS server (https://localhost:5443),
// so the API is on the SAME origin as the page.
// Same origin = the SameSite=Strict login cookie is always sent.
const API = `${window.location.origin}/api/v1`;

// Escape text before putting it in innerHTML (prevents XSS)
function esc(value) {
  const d = document.createElement('div');
  d.textContent = value ?? '';
  return d.innerHTML;
}

// Format a price in Egyptian pounds
function money(value) {
  return `EGP ${Number(value).toFixed(2)}`;
}
