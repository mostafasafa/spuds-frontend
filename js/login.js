// Only go back to one of our own pages after login (no open redirect to other sites)
function getNextPage() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && /^[a-z]+\.html(\?[a-zA-Z0-9=&]*)?$/.test(next) ? next : null;
}

loadNav().then((user) => {
  // Already logged in: no need to see the login form
  if (user) window.location.href = user.ROLE === "admin" ? "admin.html" : "index.html";
});

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault(); // stop page reload

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value; // never trim passwords

  const emailErr = document.getElementById("loginEmailErr");
  const passErr = document.getElementById("loginPassErr");
  let valid = true;

  if (!email.includes("@")) {
    emailErr.innerText = "Invalid email format";
    valid = false;
  } else emailErr.innerText = "";

  if (!password) {
    passErr.innerText = "Password is required";
    valid = false;
  } else passErr.innerText = "";

  if (!valid) return;

  const loginBtn = document.getElementById("loginBtn");
  loginBtn.disabled = true;

  try {
    const res = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password })
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // The JWT is in an HttpOnly cookie: this script cannot (and does not need to) read it
      if (data.user.role === "admin") {
        window.location.href = "admin.html";
      } else {
        window.location.href = getNextPage() || "index.html";
      }
    } else {
      // 401 wrong details, 429 too many attempts
      showAlert("loginAlert", data.message || "Login failed");
    }
  } catch (err) {
    console.error(err);
    showAlert("loginAlert", "Could not connect to server. Is the backend running?");
  } finally {
    loginBtn.disabled = false;
  }
});
