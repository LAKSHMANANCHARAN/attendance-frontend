const API = "https://attendance-backend-chi.vercel.app";

async function login() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const loginBtn = document.getElementById("loginBtn");
  const errorDiv = document.getElementById("error");

  // Clear previous errors
  errorDiv.innerText = "";

  // Validate inputs
  if (!email || !password) {
    errorDiv.innerText = "Please fill in all fields";
    return;
  }

  // Show loading state
  loginBtn.disabled = true;
  loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';

  try {
    const res = await fetch(`${API}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (data.token) {
      localStorage.setItem("token", data.token);

      const payload = JSON.parse(atob(data.token.split('.')[1]));

      if (payload.role === "admin") {
        window.location.href = "admin.html";
      } else {
        window.location.href = "employee.html";
      }
    } else {
      errorDiv.innerText = data.message || "Invalid credentials. Please try again.";
      loginBtn.disabled = false;
      loginBtn.innerHTML = '<span>Sign In</span><i class="fas fa-arrow-right"></i>';
    }
  } catch (error) {
    errorDiv.innerText = "Connection error. Please check your internet connection.";
    loginBtn.disabled = false;
    loginBtn.innerHTML = '<span>Sign In</span><i class="fas fa-arrow-right"></i>';
  }
}