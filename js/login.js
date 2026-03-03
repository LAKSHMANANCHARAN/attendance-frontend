const API = "https://attendance-backend-chi.vercel.app";

// Check if user is already logged in
window.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem("token");
  const loginTime = localStorage.getItem("loginTime");
  
  if (token && loginTime) {
    const daysSinceLogin = (Date.now() - parseInt(loginTime)) / (1000 * 60 * 60 * 24);
    
    if (daysSinceLogin < 7) {
      // Still logged in, redirect to appropriate dashboard
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload.role === "admin") {
          window.location.href = "admin.html";
        } else {
          window.location.href = "employee.html";
        }
      } catch (error) {
        // Invalid token, clear storage
        localStorage.removeItem("token");
        localStorage.removeItem("loginTime");
      }
    } else {
      // Session expired after 7 days
      localStorage.removeItem("token");
      localStorage.removeItem("loginTime");
    }
  }
});

async function login() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const loginBtn = document.getElementById("loginBtn");
  const errorDiv = document.getElementById("error");

  errorDiv.innerText = "";

  if (!email || !password) {
    errorDiv.innerText = "Please fill in all fields";
    return;
  }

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
      localStorage.setItem("loginTime", Date.now().toString());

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