// Admin Dashboard Functions
let currentAdmin = null;
let deleteType = null;
let deleteId = null;

// Initialize on page load
window.addEventListener("DOMContentLoaded", function () {
  currentAdmin = Storage.getCurrentUser();
  if (!currentAdmin || currentAdmin.role !== "admin") {
    window.location.href = "index.html";
    return;
  }

  // Load admin profile
  loadAdminProfile();

  // Load dashboard data
  updateAdminAggregateData();
  loadCustomersTable();
  loadRecentActivity();
  loadPopularTrains();
  
  // Auto-refresh dashboard every 30 seconds
  setInterval(() => {
    if (document.getElementById('admin-home-page').style.display !== 'none') {
      updateAdminAggregateData();
      loadRecentActivity();
    }
  }, 30000);
});

function navigateToAdmin(page) {
  // Hide all pages
  document.querySelectorAll(".page").forEach((p) => (p.style.display = "none"));

  // Show selected page
  const pageMap = {
    home: "admin-home-page",
    "register-train": "register-train-page",
    "admin-profile": "admin-profile-page",
  };

  const pageId = pageMap[page];
  if (pageId) {
    document.getElementById(pageId).style.display = "block";

    // Update navbar
    document.querySelectorAll(".navbar-menu a").forEach((a) => {
      a.classList.remove("active");
      if (
        (page === "home" && a.textContent === "Home") ||
        (page === "register-train" && a.textContent === "Register Train") ||
        (page === "admin-profile" && a.textContent === "Profile")
      ) {
        a.classList.add("active");
      }
    });

    // Load page-specific data
    if (page === "home") {
      updateAdminAggregateData();
      loadCustomersTable();
      loadRecentActivity();
      loadPopularTrains();
    } else if (page === "register-train") {
      loadTrainsTable();
    }
  }
}

function updateAdminAggregateData() {
  const users = JSON.parse(localStorage.getItem("users") || "[]").filter(
    (u) => u.role === "customer"
  );
  const tickets = Storage.getAllTickets();
  // const cancelledTickets = Storage.getAllCancelledTickets();
  const cancelledTickets = JSON.parse(localStorage.getItem("cancelledTickets") || "[]");
  const trains = Storage.getAllTrains();
  
  // Get today's date
  const today = new Date().toISOString().split('T')[0];
  const todayTickets = tickets.filter(t => t.bookingDate && t.bookingDate.split('T')[0] === today);
  const todayUsers = users.filter(u => u.registeredDate && u.registeredDate.split('T')[0] === today);
  
  // Calculate revenue (assuming ₹500-2000 per ticket based on class)
  const revenueMap = {
    "First Class": 2000,
    "AC Tier 1": 1500,
    "AC Tier 2": 1000,
    "AC Tier 3": 800,
    "Tatkal": 1200
  };
  const totalRevenue = tickets.reduce((sum, t) => {
    return sum + (revenueMap[t.category] || 1000) * t.quantity;
  }, 0);
  const todayRevenue = todayTickets.reduce((sum, t) => {
    return sum + (revenueMap[t.category] || 1000) * t.quantity;
  }, 0);

  document.getElementById("total-users").textContent = users.length;
  document.getElementById("total-admin-tickets").textContent = tickets.length;
  document.getElementById("total-trains").textContent = trains.length;
  document.getElementById("total-revenue").textContent = "₹" + totalRevenue.toLocaleString('en-IN');
  
  // Update change indicators
  if (document.getElementById("users-change")) {
    document.getElementById("users-change").textContent = `+${todayUsers.length} today`;
  }
  if (document.getElementById("tickets-change")) {
    document.getElementById("tickets-change").textContent = `+${todayTickets.length} today`;
  }
  if (document.getElementById("revenue-change")) {
    document.getElementById("revenue-change").textContent = `+₹${todayRevenue.toLocaleString('en-IN')} today`;
  }
  
  // Additional stats
  const activeBookings = tickets.filter(t => t.status === "Confirmed").length;
  // const cancelledTickets = tickets.filter(t => t.status === "Cancelled").length;
  // const cancelledTickets = 
  
  if (document.getElementById("active-bookings")) {
    document.getElementById("active-bookings").textContent = activeBookings;
  }
  if (document.getElementById("cancelled-tickets")) {
    document.getElementById("cancelled-tickets").textContent = cancelledTickets?.length || 0;
  }
  
  // Most popular route
  const routeCount = {};
  tickets.forEach(ticket => {
    const route = `${ticket.boardingStation} → ${ticket.destinationStation}`;
    routeCount[route] = (routeCount[route] || 0) + 1;
  });
  const popularRoute = Object.entries(routeCount).sort((a, b) => b[1] - a[1])[0];
  if (document.getElementById("popular-route") && popularRoute) {
    document.getElementById("popular-route").textContent = popularRoute[0];
    document.getElementById("popular-route").style.fontSize = "16px";
  }
  
  // Average seats per train
  const avgSeats = trains.length > 0 
    ? Math.round(trains.reduce((sum, t) => sum + (t.seats || t.numberOfSeats || 0), 0) / trains.length)
    : 0;
  if (document.getElementById("avg-seats")) {
    document.getElementById("avg-seats").textContent = avgSeats;
  }
}

function loadRecentActivity() {
  const container = document.getElementById('recent-activity-container');
  if (!container) return;
  
  const tickets = Storage.getAllTickets();
  const users = JSON.parse(localStorage.getItem("users") || "[]");
  const trains = Storage.getAllTrains();
  
  // Get recent activities (last 10)
  const activities = [];
  
  // Recent bookings
  tickets.slice(-10).forEach(ticket => {
    const user = users.find(u => u.userId === ticket.userId);
    const train = trains.find(t => t.trainId === ticket.trainId);
    activities.push({
      type: 'booking',
      text: `${user ? user.username : 'User'} booked ${ticket.quantity} ticket(s) on ${train ? train.name : ticket.trainId}`,
      date: ticket.bookingDate,
      icon: '🎫'
    });
  });
  
  // Recent user registrations
  users.filter(u => u.role === 'customer').slice(-5).forEach(user => {
    activities.push({
      type: 'registration',
      text: `New user registered: ${user.username}`,
      date: user.registeredDate,
      icon: '👤'
    });
  });
  
  // Sort by date and get last 10
  const recentActivities = activities
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 10);
  
  if (recentActivities.length === 0) {
    container.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 20px;">No recent activity</p>';
    return;
  }
  
  container.innerHTML = recentActivities.map(activity => {
    const date = new Date(activity.date);
    const timeAgo = getTimeAgo(date);
    
    return `
      <div style="padding: 12px; border-bottom: 1px solid var(--border-color); display: flex; align-items: center; gap: 15px;">
        <div style="font-size: 24px;">${activity.icon}</div>
        <div style="flex: 1;">
          <div style="color: var(--text-primary);">${activity.text}</div>
          <div style="font-size: 12px; color: var(--text-secondary); margin-top: 3px;">${timeAgo}</div>
        </div>
      </div>
    `;
  }).join('');
}

function loadPopularTrains() {
  const container = document.getElementById('popular-trains-container');
  if (!container) return;
  
  const tickets = Storage.getAllTickets();
  const trains = Storage.getAllTrains();
  
  // Count bookings per train
  const trainBookings = {};
  tickets.forEach(ticket => {
    trainBookings[ticket.trainId] = (trainBookings[ticket.trainId] || 0) + ticket.quantity;
  });
  
  // Get top 5 most booked trains
  const popularTrains = Object.entries(trainBookings)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([trainId, count]) => {
      const train = trains.find(t => t.trainId === trainId);
      return { train, count };
    })
    .filter(item => item.train);
  
  if (popularTrains.length === 0) {
    container.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 20px;">No bookings yet</p>';
    return;
  }
  
  container.innerHTML = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">
      ${popularTrains.map(({ train, count }) => `
        <div style="padding: 15px; background-color: var(--tertiary-dark); border-radius: 5px; border: 1px solid var(--border-color);">
          <div style="font-weight: bold; color: var(--accent-color); margin-bottom: 5px;">${train.name}</div>
          <div style="font-size: 14px; color: var(--text-secondary); margin-bottom: 8px;">${train.from} → ${train.to}</div>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 12px; color: var(--text-secondary);">Total Bookings:</span>
            <span style="font-weight: bold; color: var(--success-color);">${count} tickets</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function getTimeAgo(date) {
  const now = new Date();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} minute(s) ago`;
  if (hours < 24) return `${hours} hour(s) ago`;
  if (days < 7) return `${days} day(s) ago`;
  return date.toLocaleDateString();
}

function loadCustomersTable() {
  const users = JSON.parse(localStorage.getItem("users") || "[]").filter(
    (u) => u.role === "customer"
  );
  const tickets = Storage.getAllTickets();
  const tbody = document.getElementById("customers-table-body");

  tbody.innerHTML = "";

  users.forEach((user) => {
    const userTickets = tickets.filter((t) => t.userId === user.userId).length;
    const row = document.createElement("tr");

    row.innerHTML = `
            <td>${user.userId}</td>
            <td>${user.username}</td>
            <td>${user.mobile}</td>
            <td>${user.email}</td>
            <td>${userTickets}</td>
            <td>
                <button class="btn btn-danger btn-small" onclick="openDeleteModal('customer', '${user.userId}', '${user.username}')">Delete</button>
            </td>
        `;

    tbody.appendChild(row);
  });

  if (users.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="6" style="text-align: center; color: var(--text-secondary);">No customers registered yet</td></tr>';
  }
}

function handleRegisterTrain(event) {
  event.preventDefault();
  clearAllErrors("register-train-page");

  const name = document.getElementById("train-name").value;
  const seats = document.getElementById("train-seats").value;
  const from = document.getElementById("train-from").value;
  const to = document.getElementById("train-to").value;
  const owner = document.getElementById("train-owner").value;
  const firstClass = parseInt(
    document.getElementById("train-first-class").value
  );
  const acTier1 = parseInt(document.getElementById("train-ac-tier1").value);
  const acTier2 = parseInt(document.getElementById("train-ac-tier2").value);

  let isValid = true;

  // Validate fields
  if (!name || name.trim() === "") {
    showFieldError("train-name", "Train name is required");
    isValid = false;
  }

  if (!seats || seats < 50) {
    showFieldError("train-seats", "Seats must be at least 50");
    isValid = false;
  }

  if (!from || from.trim() === "") {
    showFieldError("train-from", "Boarding station is required");
    isValid = false;
  }

  if (!to || to.trim() === "") {
    showFieldError("train-to", "Destination station is required");
    isValid = false;
  }

  if (from === to) {
    showFieldError("train-to", "Boarding and destination must be different");
    isValid = false;
  }

  if (!owner || owner.trim() === "") {
    showFieldError("train-owner", "Owner is required");
    isValid = false;
  }

  const totalClassSeats = firstClass + acTier1 + acTier2;
  if (totalClassSeats !== parseInt(seats)) {
    showFieldError(
      "train-first-class",
      "Sum of class seats must equal total seats"
    );
    isValid = false;
  }

  if (!isValid) return;

  // Create train
  const train = {
    trainId: generateId("TRAIN"),
    name: name,
    // numberOfSeats: parseInt(seats),
    seats: parseInt(seats),
    from: from,
    to: to,
    owner: owner,
    classes: {
      "First Class": firstClass,
      "AC Tier 1": acTier1,
      "AC Tier 2": acTier2,
    },
    registrationDate: new Date().toISOString(),
  };

  Storage.saveTrain(train);
  showAlert("Train registered successfully", "success", "train-alert");

  // Reset form
  event.target.reset();
  loadTrainsTable();
}

function loadTrainsTable() {
  const trains = Storage.getAllTrains();
  console.log(trains);
  const tbody = document.getElementById("trains-table-body");

  tbody.innerHTML = "";

  trains.forEach((train) => {
    const row = document.createElement("tr");
    const seats = train?.seats || train?.numberOfSeats || "NA";
    const owner = train.owner || "Indian Railways";

    row.innerHTML = `
            <td>${train.trainId}</td>
            <td>${train.name}</td>
            <td>${train.from}</td>
            <td>${train.to}</td>
            <td>${seats}</td>
            <td>${owner}</td>
            <td>
                <button class="btn btn-danger btn-small" onclick="openDeleteModal('train', '${train.trainId}', '${train.name}')">Delete</button>
            </td>
        `;

    tbody.appendChild(row);
  });

  if (trains.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="7" style="text-align: center; color: var(--text-secondary);">No trains registered yet</td></tr>';
  }
}

function loadAdminProfile() {
  document.getElementById("admin-username").value = currentAdmin.username || "";
  document.getElementById("admin-email").value = currentAdmin.email || "";
  document.getElementById("admin-mobile").value = currentAdmin.mobile || "";
}

function handleAdminProfileUpdate(event) {
  event.preventDefault();
  clearAllErrors("admin-profile-page");

  const username = document.getElementById("admin-username").value;
  const email = document.getElementById("admin-email").value;
  const mobile = document.getElementById("admin-mobile").value;
  const currentPassword = document.getElementById(
    "admin-current-password"
  ).value;
  const newPassword = document.getElementById("admin-new-password").value;
  const confirmPassword = document.getElementById(
    "admin-confirm-password"
  ).value;
  const passwordToggle = document.getElementById(
    "admin-toggle-change-password"
  );
  const wantsPasswordChange = passwordToggle ? passwordToggle.checked : false;

  let isValid = true;

  // Validate Username (required)
  if (!username || username.trim() === "") {
    showFieldError("admin-username", "Username is required");
    isValid = false;
  }

  // Validate Email (required)
  if (!email || email.trim() === "") {
    showFieldError("admin-email", "Email is required");
    isValid = false;
  } else {
    const emailVal = Validations.validateEmail(email);
    if (!emailVal.valid) {
      showFieldError("admin-email", emailVal.message);
      isValid = false;
    }
  }

  // Validate Mobile (required)
  if (!mobile || mobile.trim() === "") {
    showFieldError("admin-mobile", "Mobile number is required");
    isValid = false;
  } else {
    const mobileVal = Validations.validateMobile(mobile);
    if (!mobileVal.valid) {
      showFieldError("admin-mobile", mobileVal.message);
      isValid = false;
    }
  }

  // Only validate password fields when user explicitly chose to change password
  if (wantsPasswordChange) {
    if (!currentPassword) {
      showFieldError("admin-current-password", "Current password is required");
      isValid = false;
    } else if (currentPassword !== currentAdmin.password) {
      showFieldError("admin-current-password", "Current password is incorrect");
      isValid = false;
    }

    if (!newPassword) {
      showFieldError("admin-new-password", "New password is required");
      isValid = false;
    } else {
      const passwordVal = Validations.validatePassword(newPassword);
      if (!passwordVal.valid) {
        showFieldError("admin-new-password", passwordVal.message);
        isValid = false;
      }
    }

    if (!confirmPassword) {
      showFieldError("admin-confirm-password", "Confirm password is required");
      isValid = false;
    } else {
      const confirmVal = Validations.validateConfirmPassword(
        newPassword,
        confirmPassword
      );
      if (!confirmVal.valid) {
        showFieldError("admin-confirm-password", confirmVal.message);
        isValid = false;
      }
    }
  }

  if (!isValid) return;

  // Update admin
  const updateData = { username, email, mobile };
  if (wantsPasswordChange && newPassword) {
    updateData.password = newPassword;
  }

  Storage.updateUser(currentAdmin.userId, updateData);
  currentAdmin = { ...currentAdmin, ...updateData };
  Storage.setCurrentUser(currentAdmin);

  showAlert("Profile updated successfully", "success", "profile-alert");

  // Clear password fields and toggle
  document.getElementById("admin-current-password").value = "";
  document.getElementById("admin-new-password").value = "";
  document.getElementById("admin-confirm-password").value = "";
  if (passwordToggle) {
    passwordToggle.checked = false;
    toggleAdminChangePassword();
  }
}

function toggleAdminChangePassword() {
  const card = document.getElementById("admin-change-password-card");
  const toggle = document.getElementById("admin-toggle-change-password");
  if (!card || !toggle) return;
  if (toggle.checked) {
    card.style.display = "block";
  } else {
    card.style.display = "none";
    // Clear password inputs and errors when hiding
    const fields = [
      "admin-current-password",
      "admin-new-password",
      "admin-confirm-password",
    ];
    fields.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
      clearFieldError(id);
    });
  }
}

function openDeleteModal(type, id, name) {
  deleteType = type;
  deleteId = id;

  let message = `Are you sure you want to delete ${
    type === "customer" ? "customer" : "train"
  } "${name}"?`;
  if (type === "customer") {
    message +=
      '<br><br><span style="color: var(--warning-color);">All associated tickets will also be deleted.</span>';
  }

  document.getElementById("delete-message").innerHTML = message;
  document.getElementById("deleteModal").classList.add("show");
}

function closeDeleteModal() {
  deleteType = null;
  deleteId = null;
  document.getElementById("deleteModal").classList.remove("show");
}

function confirmDelete() {
  if (deleteType === "customer") {
    // Delete all tickets associated with customer
    const tickets = Storage.getAllTickets();
    const customerTickets = tickets.filter((t) => t.userId === deleteId);
    customerTickets.forEach((t) => Storage.deleteTicket(t.ticketId));

    // Delete customer
    Storage.deleteUser(deleteId);

    showAlert("Customer deleted successfully", "success", "admin-alert");
    loadCustomersTable();
    updateAdminAggregateData();
  } else if (deleteType === "train") {
    Storage.deleteTrain(deleteId);
    showAlert("Train deleted successfully", "success", "train-alert");
    loadTrainsTable();
    updateAdminAggregateData();
  }

  closeDeleteModal();
}

function handleAdminLogout() {
  if (confirm("Are you sure you want to logout?")) {
    Storage.logout();
    window.location.href = "index.html";
  }
}
