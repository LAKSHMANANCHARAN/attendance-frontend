const API = "https://attendance-backend-chi.vercel.app";
const token = localStorage.getItem("token");
const loginTime = localStorage.getItem("loginTime");

// Check session validity
if (!token || !loginTime) {
  window.location.href = "index.html";
} else {
  const daysSinceLogin = (Date.now() - parseInt(loginTime)) / (1000 * 60 * 60 * 24);
  if (daysSinceLogin >= 7) {
    localStorage.removeItem("token");
    localStorage.removeItem("loginTime");
    window.location.href = "index.html";
  }
}

let todayAttendance = null;

// Update current date and time
function updateDateTime() {
  const now = new Date();
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById("currentDate").innerText = now.toLocaleDateString('en-US', options);
  document.getElementById("currentTime").innerText = now.toLocaleTimeString();
}
setInterval(updateDateTime, 1000);
updateDateTime();

// Load today's attendance on page load
window.addEventListener('DOMContentLoaded', loadTodayAttendance);

async function loadTodayAttendance() {
  try {
    const res = await fetch(`${API}/api/attendance/today`, {
      headers: { "Authorization": token }
    });
    
    todayAttendance = await res.json();
    
    if (todayAttendance && todayAttendance._id) {
      updateStatus("checkInStatus", new Date(todayAttendance.checkInTime).toLocaleTimeString());
      
      if (todayAttendance.checkInLocation) {
        const lat = todayAttendance.checkInLocation.latitude;
        const lng = todayAttendance.checkInLocation.longitude;
        updateStatus("locationStatus", `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      }
      
      if (todayAttendance.checkOutTime) {
        updateStatus("checkOutStatus", new Date(todayAttendance.checkOutTime).toLocaleTimeString());
      }
    }
  } catch (error) {
    console.error("Error loading today's attendance:", error);
  }
}

function getLocation(callback) {
  if (!navigator.geolocation) {
    showMessage("Geolocation is not supported by your browser", "error");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    pos => callback(pos.coords.latitude, pos.coords.longitude),
    error => {
      showMessage("Unable to retrieve your location. Please enable location services.", "error");
    }
  );
}

async function checkIn() {
  if (todayAttendance && todayAttendance._id) {
    showMessage("You have already checked in today!", "error");
    return;
  }

  const btn = event.target;
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Checking In...';

  getLocation(async (lat, lng) => {
    try {
      const res = await fetch(`${API}/api/attendance/checkin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token
        },
        body: JSON.stringify({ latitude: lat, longitude: lng })
      });

      const data = await res.json();
      
      if (res.ok) {
        showMessage(data.message || "Check-in successful!", "success");
        todayAttendance = { _id: data.attendanceId, checkInTime: new Date() };
        updateStatus("checkInStatus", new Date().toLocaleTimeString());
        updateStatus("locationStatus", `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      } else {
        showMessage(data.message || "Check-in failed. Please try again.", "error");
      }
    } catch (error) {
      showMessage("Connection error. Please check your internet connection.", "error");
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-fingerprint"></i> Check In Now';
    }
  });
}

async function checkOut() {
  if (!todayAttendance || !todayAttendance._id) {
    showMessage("Please check in first before checking out!", "error");
    return;
  }

  if (todayAttendance.checkOutTime) {
    showMessage("You have already checked out today!", "error");
    return;
  }

  const btn = event.target;
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Checking Out...';

  getLocation(async (lat, lng) => {
    try {
      const res = await fetch(`${API}/api/attendance/checkout/${todayAttendance._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token
        },
        body: JSON.stringify({ latitude: lat, longitude: lng })
      });

      const data = await res.json();
      
      if (res.ok) {
        showMessage(data.message || "Check-out successful!", "success");
        todayAttendance.checkOutTime = new Date();
        updateStatus("checkOutStatus", new Date().toLocaleTimeString());
      } else {
        showMessage(data.message || "Check-out failed. Please try again.", "error");
      }
    } catch (error) {
      showMessage("Connection error. Please check your internet connection.", "error");
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-door-open"></i> Check Out Now';
    }
  });
}

function showMessage(message, type) {
  const msgBox = document.getElementById("msg");
  msgBox.innerText = message;
  msgBox.className = `message-box ${type}`;
  
  setTimeout(() => {
    msgBox.innerText = "";
    msgBox.className = "message-box";
  }, 5000);
}

function updateStatus(elementId, value) {
  document.getElementById(elementId).innerText = value;
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("loginTime");
  window.location.href = "index.html";
}