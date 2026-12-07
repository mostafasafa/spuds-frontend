loadNav().then((user) => {
  if (user) window.location.href = "index.html";
});

document.getElementById("signupForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.getElementById("signupName").value.trim();
  const email = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value; // never trim passwords
  const confirm = document.getElementById("signupConfirm").value;

  const nameErr = document.getElementById("nameErr");
  const emailErr = document.getElementById("signupEmailErr");
  const passErr = document.getElementById("signupPassErr");
  const confirmErr = document.getElementById("confirmErr");
  let valid = true;

  if (name.length < 2) {
    nameErr.innerText = "Name too short";
    valid = false;
  } else nameErr.innerText = "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    emailErr.innerText = "Invalid email";
    valid = false;
  } else emailErr.innerText = "";

  // Same rule as the backend: 8+ chars, upper, lower, number, special
  const strong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
  if (!strong.test(password)) {
    passErr.innerText = "8+ chars with upper, lower, number and special character";
    valid = false;
  } else passErr.innerText = "";

  if (confirm !== password) {
    confirmErr.innerText = "Passwords do not match";
    valid = false;
  } else confirmErr.innerText = "";

  if (!valid) return;

  const signupBtn = document.getElementById("signupBtn");
  signupBtn.disabled = true;

  try {
    const res = await fetch(`${API}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      // backend expects "username", not "name"
      body: JSON.stringify({ username: name, email, password })
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // backend already set the login cookie
      window.location.href = "index.html";
    } else {
      // 400 validation error, 409 email already exists
      showAlert("signupAlert", data.message || "Signup failed");
    }
  } catch (err) {
    console.error(err);
    showAlert("signupAlert", "Could not connect to server. Is the backend running?");
  } finally {
    signupBtn.disabled = false;
  }
});
