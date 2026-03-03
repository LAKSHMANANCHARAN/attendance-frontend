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

let allAttendanceData = [];
let filteredData = [];

// Update current time
function updateTime() {
  const now = new Date();
  document.getElementById("currentTime").innerText = now.toLocaleTimeString();
}
setInterval(updateTime, 1000);
updateTime();

// Load logs on page load
window.addEventListener('DOMContentLoaded', () => {
  loadLogs();
  setDefaultDates();
});

function setDefaultDates() {
  const today = new Date();
  const endDate = today.toISOString().split('T')[0];
  const startDate = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
  
  document.getElementById('startDate').value = startDate;
  document.getElementById('endDate').value = endDate;
}

function updateFilterOptions() {
  const filterType = document.getElementById('filterType').value;
  const customRange = document.getElementById('customDateRange');
  
  if (filterType === 'custom') {
    customRange.style.display = 'flex';
  } else {
    customRange.style.display = 'none';
  }
}

function getDateRange() {
  const filterType = document.getElementById('filterType').value;
  const now = new Date();
  let startDate, endDate;
  
  switch(filterType) {
    case 'today':
      startDate = new Date(now.setHours(0, 0, 0, 0));
      endDate = new Date(now.setHours(23, 59, 59, 999));
      break;
    case 'week':
      const firstDay = now.getDate() - now.getDay();
      startDate = new Date(now.setDate(firstDay));
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date();
      endDate.setHours(23, 59, 59, 999);
      break;
    case 'month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      break;
    case 'year':
      startDate = new Date(now.getFullYear(), 0, 1);
      endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
      break;
    case 'custom':
      const start = document.getElementById('startDate').value;
      const end = document.getElementById('endDate').value;
      if (!start || !end) return null;
      startDate = new Date(start);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(end);
      endDate.setHours(23, 59, 59, 999);
      break;
    case 'all':
    default:
      return null;
  }
  
  return { startDate, endDate };
}

function applyFilter() {
  const dateRange = getDateRange();
  
  if (!dateRange) {
    filteredData = allAttendanceData;
  } else {
    filteredData = allAttendanceData.filter(item => {
      const checkInDate = new Date(item.checkInTime);
      return checkInDate >= dateRange.startDate && checkInDate <= dateRange.endDate;
    });
  }
  
  displayData(filteredData);
}

async function loadLogs() {
  const tbody = document.querySelector("tbody");
  const mobileCards = document.getElementById("mobileCards");
  
  tbody.innerHTML = '<tr class="loading-row"><td colspan="5"><div class="loader"></div><p>Loading...</p></td></tr>';
  mobileCards.innerHTML = '<div class="loading-card"><div class="loader"></div><p>Loading...</p></div>';

  try {
    const res = await fetch(`${API}/api/attendance/all`, {
      headers: { "Authorization": token }
    });

    allAttendanceData = await res.json();
    
    if (allAttendanceData.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 40px; color: var(--gray);">No attendance records found</td></tr>';
      mobileCards.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>No attendance records found</p></div>';
      updateStats(0, 0);
      return;
    }

    // Apply default filter (this month)
    applyFilter();
  } catch (error) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 40px; color: var(--danger-color);"><i class="fas fa-exclamation-triangle"></i> Error loading data</td></tr>';
    mobileCards.innerHTML = '<div class="error-state"><i class="fas fa-exclamation-triangle"></i><p>Error loading data</p></div>';
  }
}

function displayData(data) {
  const tbody = document.querySelector("tbody");
  const mobileCards = document.getElementById("mobileCards");
  
  tbody.innerHTML = "";
  mobileCards.innerHTML = "";

  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 40px; color: var(--gray);">No records found for selected period</td></tr>';
    mobileCards.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>No records found for selected period</p></div>';
    updateStats(0, 0);
    return;
  }

  const uniqueEmployees = new Set();
  const today = new Date().toDateString();
  let checkedInToday = 0;

  data.forEach(item => {
    uniqueEmployees.add(item.name);
    const checkInDate = new Date(item.checkInTime).toDateString();
    if (checkInDate === today) {
      checkedInToday++;
    }

    // Check In Location
    const checkInLat = item.checkInLocation?.latitude || "N/A";
    const checkInLng = item.checkInLocation?.longitude || "N/A";
    const checkInMapLink = checkInLat !== "N/A" ? `https://www.google.com/maps?q=${checkInLat},${checkInLng}` : "#";

    // Check Out Location
    const checkOutLat = item.checkOutLocation?.latitude || "N/A";
    const checkOutLng = item.checkOutLocation?.longitude || "N/A";
    const checkOutMapLink = checkOutLat !== "N/A" ? `https://www.google.com/maps?q=${checkOutLat},${checkOutLng}` : "#";

    const checkOutTime = item.checkOutTime 
      ? new Date(item.checkOutTime).toLocaleString()
      : '<span style="color: var(--warning-color);">Not checked out</span>';

    // Desktop Table Row
    const row = `
      <tr>
        <td><i class="fas fa-user" style="color: var(--primary-color); margin-right: 8px;"></i>${item.name}</td>
        <td>${new Date(item.checkInTime).toLocaleString()}</td>
        <td>${checkOutTime}</td>
        <td>
          ${checkInLat !== "N/A" ? `<i class="fas fa-map-marker-alt" style="color: var(--secondary-color); margin-right: 5px;"></i>${checkInLat.toFixed(4)}, ${checkInLng.toFixed(4)}` : 'N/A'}<br>
          ${checkInLat !== "N/A" ? `<a href="${checkInMapLink}" target="_blank"><i class="fas fa-external-link-alt"></i> View on Map</a>` : ''}
        </td>
        <td>
          ${checkOutLat !== "N/A" ? `<i class="fas fa-map-marker-alt" style="color: var(--danger-color); margin-right: 5px;"></i>${checkOutLat.toFixed(4)}, ${checkOutLng.toFixed(4)}` : '<span style="color: var(--gray);">N/A</span>'}<br>
          ${checkOutLat !== "N/A" ? `<a href="${checkOutMapLink}" target="_blank"><i class="fas fa-external-link-alt"></i> View on Map</a>` : ''}
        </td>
      </tr>
    `;
    tbody.innerHTML += row;

    // Mobile Card
    const card = `
      <div class="attendance-card">
        <div class="card-header">
          <div class="employee-name">
            <i class="fas fa-user-circle"></i>
            <span>${item.name}</span>
          </div>
          <div class="status-badge ${item.checkOutTime ? 'completed' : 'active'}">
            ${item.checkOutTime ? '<i class="fas fa-check-circle"></i> Completed' : '<i class="fas fa-clock"></i> Active'}
          </div>
        </div>
        
        <div class="card-body">
          <div class="time-section">
            <div class="time-item check-in">
              <div class="time-label">
                <i class="fas fa-sign-in-alt"></i> Check In
              </div>
              <div class="time-value">${new Date(item.checkInTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
              ${checkInLat !== "N/A" ? `
                <a href="${checkInMapLink}" target="_blank" class="location-link">
                  <i class="fas fa-map-marker-alt"></i> ${checkInLat.toFixed(4)}, ${checkInLng.toFixed(4)}
                </a>
              ` : '<span class="no-location">No location</span>'}
            </div>
            
            <div class="time-divider"></div>
            
            <div class="time-item check-out">
              <div class="time-label">
                <i class="fas fa-sign-out-alt"></i> Check Out
              </div>
              <div class="time-value">${item.checkOutTime ? new Date(item.checkOutTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '<span class="pending">Pending</span>'}</div>
              ${checkOutLat !== "N/A" ? `
                <a href="${checkOutMapLink}" target="_blank" class="location-link">
                  <i class="fas fa-map-marker-alt"></i> ${checkOutLat.toFixed(4)}, ${checkOutLng.toFixed(4)}
                </a>
              ` : '<span class="no-location">No location</span>'}
            </div>
          </div>
        </div>
      </div>
    `;
    mobileCards.innerHTML += card;
  });

  updateStats(uniqueEmployees.size, checkedInToday);
}

function updateStats(total, checkedIn) {
  document.getElementById("totalEmployees").innerText = total;
  document.getElementById("checkedIn").innerText = checkedIn;
}

function filterTable() {
  const input = document.getElementById("searchInput");
  const filter = input.value.toUpperCase();
  
  // Filter desktop table
  const table = document.getElementById("table");
  const tr = table.getElementsByTagName("tr");
  for (let i = 1; i < tr.length; i++) {
    const td = tr[i].getElementsByTagName("td")[0];
    if (td) {
      const txtValue = td.textContent || td.innerText;
      tr[i].style.display = txtValue.toUpperCase().indexOf(filter) > -1 ? "" : "none";
    }
  }
  
  // Filter mobile cards
  const cards = document.querySelectorAll(".attendance-card");
  cards.forEach(card => {
    const name = card.querySelector(".employee-name span")?.textContent || "";
    card.style.display = name.toUpperCase().indexOf(filter) > -1 ? "" : "none";
  });
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("loginTime");
  window.location.href = "index.html";
}