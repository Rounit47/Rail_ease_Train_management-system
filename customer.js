// Customer Dashboard Functions
let currentUser = null;
let cancellingTicketId = null;

// Indian Railway Stations List
const STATIONS = [
  "New Delhi", "Delhi", "Mumbai Central", "Mumbai", "Bangalore", "Chennai", 
  "Kolkata", "Howrah", "Hyderabad", "Pune", "Ahmedabad", "Lucknow", 
  "Bhopal", "Goa", "Mangalore", "Mysore", "Ranchi", "Chandigarh",
  "Jaipur", "Surat", "Nagpur", "Indore", "Vadodara", "Coimbatore",
  "Patna", "Varanasi", "Agra", "Amritsar", "Ludhiana", "Jalandhar",
  "Kanpur", "Allahabad", "Gwalior", "Jhansi", "Bhubaneswar", "Bilaspur",
  "Raipur", "Jabalpur", "Bareilly", "Moradabad", "Aligarh", "Mathura",
  "Bharatpur", "Kota", "Ajmer", "Udaipur", "Jodhpur", "Bikaner",
  "Jammu", "Srinagar", "Dehradun", "Haridwar", "Rishikesh", "Nainital"
];

// Station aliases - maps common names to actual station names in database
const STATION_ALIASES = {
  "kolkata": "howrah",
  "howrah": "kolkata",
  "delhi": "new delhi",
  "new delhi": "delhi",
  "mumbai": "mumbai central",
  "mumbai central": "mumbai"
};

// Normalize station name for search
function normalizeStationName(station) {
  if (!station) return "";
  const lower = station.toLowerCase().trim();
  return STATION_ALIASES[lower] || lower;
}

// Initialize on page load
window.addEventListener("DOMContentLoaded", function () {
  currentUser = Storage.getCurrentUser();
  if (!currentUser) {
    window.location.href = "index.html";
    return;
  }

  // Set user info on booking form
  document.getElementById("booking-id").value = currentUser.userId;
  document.getElementById("booking-mobile").value = currentUser.mobile;

  // Load trains
  loadAvailableTrains();
  
  // Ensure trains are initialized
  ensureTrainsInitialized();

  // Load aggregate data
  updateAggregateData();
  
  // Load dynamic dashboard content
  loadRecentBookings();
  loadPopularRoutes();

  // Set minimum date to today
  const today = getCurrentDate();
  document.getElementById("booking-date").setAttribute("min", today);
  if (document.getElementById("search-date")) {
    document.getElementById("search-date").setAttribute("min", today);
  }

  // Initialize station autocomplete
  initializeStationAutocomplete();
});

// Station Autocomplete Functions
function showStationSuggestions(input, suggestionsId) {
  const value = input.value.toLowerCase().trim();
  const suggestionsDiv = document.getElementById(suggestionsId);
  
  if (!value) {
    suggestionsDiv.classList.remove('show');
    return;
  }

  const filtered = STATIONS.filter(station => 
    station.toLowerCase().includes(value)
  ).slice(0, 8); // Show max 8 suggestions

  if (filtered.length === 0) {
    suggestionsDiv.classList.remove('show');
    return;
  }

  suggestionsDiv.innerHTML = filtered.map(station => 
    `<div class="station-suggestion-item" onclick="selectStation('${station}', '${input.id}', '${suggestionsId}')">${station}</div>`
  ).join('');

  suggestionsDiv.classList.add('show');
}

function selectStation(station, inputId, suggestionsId) {
  document.getElementById(inputId).value = station;
  document.getElementById(suggestionsId).classList.remove('show');
  
  // Trigger filter if it's a booking or search field
  if (inputId === 'booking-boarding' || inputId === 'booking-destination') {
    filterTrainsByRoute();
  }
}

function initializeStationAutocomplete() {
  // Close suggestions when clicking outside
  document.addEventListener('click', function(e) {
    if (!e.target.closest('.form-group[style*="position: relative"]')) {
      document.querySelectorAll('.station-suggestions').forEach(s => {
        s.classList.remove('show');
      });
    }
  });
}

function switchStations() {
  const from = document.getElementById('booking-boarding');
  const to = document.getElementById('booking-destination');
  const temp = from.value;
  from.value = to.value;
  to.value = temp;
  filterTrainsByRoute();
}

function switchSearchStations() {
  const from = document.getElementById('search-origin');
  const to = document.getElementById('search-destination');
  const temp = from.value;
  from.value = to.value;
  to.value = temp;
}

function navigateTo(page) {
  // Hide all pages
  document.querySelectorAll(".page").forEach((p) => (p.style.display = "none"));

  // Show selected page
  const pageMap = {
    home: "home-page",
    "train-search": "train-search-page",
    "book-ticket": "book-ticket-page",
    "view-tickets": "view-tickets-page",
    "update-details": "update-details-page",
    "booking-confirmation": "booking-confirmation-page",
  };

  const pageId = pageMap[page];
  if (pageId) {
    document.getElementById(pageId).style.display = "block";

    // Update navbar
    document.querySelectorAll(".navbar-menu a").forEach((a) => {
      a.classList.remove("active");
      if (
        (page === "home" && a.textContent === "Home") ||
        (page === "train-search" && a.textContent === "Train Search and Seat Availability") ||
        (page === "book-ticket" && a.textContent === "Book Ticket") ||
        (page === "view-tickets" && a.textContent === "View Tickets") ||
        (page === "update-details" && a.textContent === "Update Details")
      ) {
        a.classList.add("active");
      }
    });

    // Load page-specific data
    if (page === "view-tickets") {
      loadTickets();
      loadFilterOptions();
    } else if (page === "update-details") {
      loadUserDetails();
    } else if (page === "train-search") {
      // Clear previous search results
      document.getElementById("search-results-container").innerHTML = "";
    }
  }
}

function ensureTrainsInitialized() {
  const trains = Storage.getAllTrains();
  if (trains.length === 0) {
    // Reinitialize trains if none exist
    Storage.initialize();
    console.log('Trains reinitialized');
  }
}

function loadAvailableTrains() {
  const trains = Storage.getAllTrains();
  const trainSelect = document.getElementById("booking-train");
  
  if (!trainSelect) return;

  trainSelect.innerHTML =
    '<option value="">Select boarding and destination first</option>';

  // Load all trains initially (will be filtered when stations are selected)
  trains.forEach((train) => {
    const option = document.createElement("option");
    option.value = train.trainId;
    option.textContent = `${train.name} (${train.from} → ${train.to})`;
    trainSelect.appendChild(option);
  });
}

function filterTrainsByRoute() {
  const boarding = document.getElementById("booking-boarding").value.trim();
  const destination = document
    .getElementById("booking-destination")
    .value.trim();
  const trainSelect = document.getElementById("booking-train");

  // If either field is empty, show all trains
  if (!boarding || !destination) {
    const trains = Storage.getAllTrains();
    trainSelect.innerHTML =
      '<option value="">Select boarding and destination first</option>';

    trains.forEach((train) => {
      const option = document.createElement("option");
      option.value = train.trainId;
      option.textContent = `${train.name} (${train.from} → ${train.to})`;
      trainSelect.appendChild(option);
    });
    return;
  }

  // Filter trains based on boarding and destination stations (case-insensitive partial match with aliases)
  const trains = Storage.getAllTrains();
  const normalizedFrom = normalizeStationName(boarding);
  const normalizedTo = normalizeStationName(destination);
  
  const matchingTrains = trains.filter((train) => {
    const trainFrom = train.from.toLowerCase();
    const trainTo = train.to.toLowerCase();
    const searchFrom = normalizedFrom;
    const searchTo = normalizedTo;
    
    // Check direct match
    let fromMatch = trainFrom.includes(searchFrom) || searchFrom.includes(trainFrom);
    let toMatch = trainTo.includes(searchTo) || searchTo.includes(trainTo);
    
    // Check alias match
    if (!fromMatch && STATION_ALIASES[searchFrom]) {
      fromMatch = trainFrom.includes(STATION_ALIASES[searchFrom]) || STATION_ALIASES[searchFrom].includes(trainFrom);
    }
    if (!fromMatch && STATION_ALIASES[trainFrom]) {
      fromMatch = searchFrom.includes(STATION_ALIASES[trainFrom]) || STATION_ALIASES[trainFrom].includes(searchFrom);
    }
    
    if (!toMatch && STATION_ALIASES[searchTo]) {
      toMatch = trainTo.includes(STATION_ALIASES[searchTo]) || STATION_ALIASES[searchTo].includes(trainTo);
    }
    if (!toMatch && STATION_ALIASES[trainTo]) {
      toMatch = searchTo.includes(STATION_ALIASES[trainTo]) || STATION_ALIASES[trainTo].includes(searchTo);
    }
    
    return fromMatch && toMatch;
  });

  trainSelect.innerHTML = "";

  if (matchingTrains.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "No trains available for this route";
    trainSelect.appendChild(option);
  } else {
    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = `${matchingTrains.length} train(s) available`;
    trainSelect.appendChild(defaultOption);

    matchingTrains.forEach((train) => {
      const option = document.createElement("option");
      option.value = train.trainId;
      const owner = train.owner || "Indian Railway";
      const totalSeats = train.seats || train.numberOfSeats || 0;
      option.textContent = `${train.name} - ${owner} (${totalSeats} total seats)`;
      trainSelect.appendChild(option);
    });
  }
}

// Update UI/details when a train is selected
function updateTrainDetails() {
  try {
    const trainSelect = document.getElementById("booking-train");
    const catSelect = document.getElementById("booking-category");
    if (!trainSelect) return;

    const trainId = trainSelect.value;
    if (!trainId) return;

    const trains = Storage.getAllTrains();
    const train = trains.find((t) => t.trainId === trainId);
    if (!train) return;

    const category = catSelect ? catSelect.value : "";
    let info = `${train.name} (${train.from} → ${train.to}) [${train.departureTime || "06:00 AM"} - ${train.arrivalTime || "10:00 PM"}]`;
    if (train.classes && category && train.classes[category] !== undefined) {
      info += ` — ${train.classes[category]} ${category} seat(s) available`;
    } else if (train.seats) {
      info += ` — ${train.seats} total seats`;
    }

    // Use booking-alert to show brief info
    if (document.getElementById("booking-alert")) {
      showAlert(info, "success", "booking-alert");
    }
  } catch (e) {
    console.error("updateTrainDetails error:", e);
  }
}

function updateAggregateData() {
  // const tickets = Storage.getTicketsByUserId(currentUser.userId);

  // document.getElementById("total-tickets").textContent = tickets.length;

  // let firstClass = 0,
  //   acTier1 = 0,
  //   acTier2 = 0,
  //   acTier3 = 0;
  // tickets.forEach((ticket) => {
  //   if (ticket.category === "First Class") firstClass += ticket.quantity;
  //   if (ticket.category === "AC Tier 1") acTier1 += ticket.quantity;
  //   if (ticket.category === "AC Tier 2") acTier2 += ticket.quantity;
  //   if (ticket.category === "AC Tier 3") acTier3 += ticket.quantity;
  // });

  // document.getElementById("first-class-tickets").textContent = firstClass;
  // document.getElementById("ac-tier1-tickets").textContent = acTier1;
  // document.getElementById("ac-tier2-tickets").textContent = acTier2;
  // if (document.getElementById("ac-tier3-tickets")) {
  //   document.getElementById("ac-tier3-tickets").textContent = acTier3;
  // }
}

function handleBookTicket(event) {
  event.preventDefault();
  clearAllErrors("book-ticket-page");

  const name = document.getElementById("booking-name").value;
  const age = document.getElementById("booking-age").value;
  const date = document.getElementById("booking-date").value;
  const boarding = document.getElementById("booking-boarding").value;
  const destination = document.getElementById("booking-destination").value;
  const category = document.getElementById("booking-category").value;
  const trainId = document.getElementById("booking-train").value;
  const quantity = document.getElementById("booking-quantity").value;

  // Validate all fields
  let isValid = true;

  if (!name || name.trim() === "") {
    showFieldError("booking-name", "Name is required");
    isValid = false;
  }

  if (!age || age < 1 || age > 120) {
    showFieldError("booking-age", "Valid age is required");
    isValid = false;
  }

  if (!date) {
    showFieldError("booking-date", "Travel date is required");
    isValid = false;
  }

  if (!boarding || boarding.trim() === "") {
    showFieldError("booking-boarding", "Boarding station is required");
    isValid = false;
  }

  if (!destination || destination.trim() === "") {
    showFieldError("booking-destination", "Destination station is required");
    isValid = false;
  }

  if (boarding === destination) {
    showFieldError(
      "booking-destination",
      "Boarding and destination must be different"
    );
    isValid = false;
  }

  // category is optional for simplified booking validation (only route is checked)

  if (!trainId) {
    showFieldError("booking-train", "Train selection is required");
    isValid = false;
  } else {
    // Debug info
    console.log("Booking debug:", {
      boarding,
      destination,
      category,
      trainId,
      quantity,
    });

    // Only validate that the selected train serves the given boarding->destination
    const routeValidation = Validations.isTrainOnRoute(
      trainId,
      boarding,
      destination
    );

    if (!routeValidation.valid) {
      showFieldError("booking-train", routeValidation.message);
      isValid = false;
    }
  }

  if (!quantity || quantity < 1 || quantity > 10) {
    showFieldError(
      "booking-quantity",
      "Valid ticket quantity is required (1-10)"
    );
    isValid = false;
  }

  if (!isValid) return;

  // Create booking
  const booking = {
    ticketId: generateId("TICKET"),
    userId: currentUser.userId,
    trainId: trainId,
    name: name,
    age: age,
    boardingStation: boarding,
    destinationStation: destination,
    travelDate: date,
    category: category,
    quantity: parseInt(quantity),
    bookingDate: new Date().toISOString(),
    status: "Confirmed",
  };

  Storage.saveTicket(booking);

  // Decrement available seats for the booked category and persist trains
  try {
    let trains = JSON.parse(localStorage.getItem("trains") || "[]");
    const sel = trains.find((t) => t.trainId === booking.trainId);
    if (sel) {
      // Update seat availability for the booked category
      if (sel.classes && sel.classes[booking.category] !== undefined) {
        sel.classes[booking.category] = Math.max(
          0,
          sel.classes[booking.category] - booking.quantity
        );
      }
      
      // Also update total seats if available
      if (sel.seats) {
        sel.seats = Math.max(0, sel.seats - booking.quantity);
      }
      if (sel.numberOfSeats) {
        sel.numberOfSeats = Math.max(0, sel.numberOfSeats - booking.quantity);
      }
      
      // Save updated trains back to localStorage
      localStorage.setItem("trains", JSON.stringify(trains));
      
      // Show success message with updated availability
      const remainingSeats = sel.classes && sel.classes[booking.category] !== undefined 
        ? sel.classes[booking.category] 
        : 0;
      console.log(`Booking successful! Remaining ${booking.category} seats: ${remainingSeats}`);
    }
  } catch (e) {
    console.error("Error updating train seats after booking:", e);
  }

  // Show confirmation
  showConfirmation(booking);
}

function showConfirmation(booking) {
  const trains = Storage.getAllTrains();
  const train = trains.find((t) => t.trainId === booking.trainId);

  document.getElementById("confirm-booking-id").textContent = booking.ticketId;
  document.getElementById("confirm-train-id").textContent = booking.trainId;
  document.getElementById("confirm-name").textContent = booking.name;
  document.getElementById("confirm-boarding").textContent =
    booking.boardingStation;
  document.getElementById("confirm-destination").textContent =
    booking.destinationStation;
  document.getElementById("confirm-date").textContent = booking.travelDate;
  document.getElementById("confirm-quantity").textContent = booking.quantity;
  document.getElementById("confirm-category").textContent = booking.category;

  navigateTo("booking-confirmation");
}

function loadTickets() {
  const tickets = Storage.getHistoryByUserId(currentUser.userId);
  filteredTickets = null;
  displayTickets(tickets);
}

function openCancelModal(ticketId) {
  cancellingTicketId = ticketId;
  document.getElementById("cancelModal").classList.add("show");
}

function closeCancelModal() {
  cancellingTicketId = null;
  document.getElementById("cancelModal").classList.remove("show");
}

function confirmCancelTicket() {
  if (cancellingTicketId) {
    Storage.deleteTicket(cancellingTicketId);
    closeCancelModal();
    showAlert("Ticket cancelled successfully", "success", "tickets-alert");
    loadTickets();
    updateAggregateData();
  }
}

function loadUserDetails() {
  document.getElementById("update-email").value = currentUser.email || "";
  document.getElementById("update-mobile").value = currentUser.mobile || "";
  document.getElementById("update-address").value = currentUser.address || "";
}

function handleUpdateDetails(event) {
  event.preventDefault();
  clearAllErrors("update-details-page");

  const email = document.getElementById("update-email").value;
  const mobile = document.getElementById("update-mobile").value;
  const address = document.getElementById("update-address").value;
  const currentPassword = document.getElementById("current-password").value;
  const newPassword = document.getElementById("new-password").value;
  const confirmPassword = document.getElementById("confirm-new-password").value;
  const passwordToggle = document.getElementById("toggle-change-password");
  const wantsPasswordChange = passwordToggle ? passwordToggle.checked : false;

  let isValid = true;

  // Validate Email (required)
  if (!email || email.trim() === "") {
    showFieldError("update-email", "Email is required");
    isValid = false;
  } else {
    const emailVal = Validations.validateEmail(email);
    if (!emailVal.valid) {
      showFieldError("update-email", emailVal.message);
      isValid = false;
    }
  }

  // Validate Mobile (required)
  if (!mobile || mobile.trim() === "") {
    showFieldError("update-mobile", "Mobile number is required");
    isValid = false;
  } else {
    const mobileVal = Validations.validateMobile(mobile);
    if (!mobileVal.valid) {
      showFieldError("update-mobile", mobileVal.message);
      isValid = false;
    }
  }

  // Validate Address (required)
  if (!address || address.trim() === "") {
    showFieldError("update-address", "Address is required");
    isValid = false;
  } else if (address.trim().length < 5) {
    showFieldError("update-address", "Address must be at least 5 characters");
    isValid = false;
  }

  // Only validate password fields when user explicitly chose to change password
  if (wantsPasswordChange) {
    if (!currentPassword) {
      showFieldError("current-password", "Current password is required");
      isValid = false;
    } else if (currentPassword !== currentUser.password) {
      showFieldError("current-password", "Current password is incorrect");
      isValid = false;
    }

    if (!newPassword) {
      showFieldError("new-password", "New password is required");
      isValid = false;
    } else {
      const passwordVal = Validations.validatePassword(newPassword);
      if (!passwordVal.valid) {
        showFieldError("new-password", passwordVal.message);
        isValid = false;
      }
    }

    if (!confirmPassword) {
      showFieldError("confirm-new-password", "Confirm password is required");
      isValid = false;
    } else {
      const confirmVal = Validations.validateConfirmPassword(
        newPassword,
        confirmPassword
      );
      if (!confirmVal.valid) {
        showFieldError("confirm-new-password", confirmVal.message);
        isValid = false;
      }
    }
  }

  if (!isValid) return;

  // Update user (only include address if it's not empty)
  const updateData = { email, mobile };
  if (address && address.trim().length > 0) {
    updateData.address = address;
  }
  if (wantsPasswordChange && newPassword) {
    updateData.password = newPassword;
  }

  Storage.updateUser(currentUser.userId, updateData);
  currentUser = { ...currentUser, ...updateData };
  Storage.setCurrentUser(currentUser);

  showAlert("Details updated successfully", "success", "update-alert");

  // Clear password fields and toggle
  if (document.getElementById("current-password"))
    document.getElementById("current-password").value = "";
  if (document.getElementById("new-password"))
    document.getElementById("new-password").value = "";
  if (document.getElementById("confirm-new-password"))
    document.getElementById("confirm-new-password").value = "";
  if (passwordToggle) {
    passwordToggle.checked = false;
    toggleChangePassword();
  }
}

function toggleChangePassword() {
  const card = document.getElementById("change-password-card");
  const toggle = document.getElementById("toggle-change-password");
  if (!card || !toggle) return;
  if (toggle.checked) {
    card.style.display = "block";
  } else {
    card.style.display = "none";
    // clear password inputs and errors when hiding
    const fields = ["current-password", "new-password", "confirm-new-password"];
    fields.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
      clearFieldError(id);
    });
  }
}

function handleTrainSearch(event) {
  event.preventDefault();
  clearAllErrors("train-search-page");

  const origin = document.getElementById("search-origin").value.trim();
  const destination = document.getElementById("search-destination").value.trim();
  const date = document.getElementById("search-date").value;

  // Validate
  if (!origin) {
    showFieldError("search-origin", "Origin station is required");
    return;
  }

  if (!destination) {
    showFieldError("search-destination", "Destination station is required");
    return;
  }

  if (origin === destination) {
    showFieldError("search-destination", "Origin and destination must be different");
    return;
  }

  if (!date) {
    showFieldError("search-date", "Travel date is required");
    return;
  }

  // Search for trains (case-insensitive partial match with aliases)
  const trains = Storage.getAllTrains();
  const normalizedFrom = normalizeStationName(origin);
  const normalizedTo = normalizeStationName(destination);
  
  const matchingTrains = trains.filter((train) => {
    const trainFrom = train.from.toLowerCase();
    const trainTo = train.to.toLowerCase();
    const searchFrom = normalizedFrom;
    const searchTo = normalizedTo;
    
    // Check direct match
    let fromMatch = trainFrom.includes(searchFrom) || searchFrom.includes(trainFrom);
    let toMatch = trainTo.includes(searchTo) || searchTo.includes(trainTo);
    
    // Check alias match
    if (!fromMatch && STATION_ALIASES[searchFrom]) {
      fromMatch = trainFrom.includes(STATION_ALIASES[searchFrom]) || STATION_ALIASES[searchFrom].includes(trainFrom);
    }
    if (!fromMatch && STATION_ALIASES[trainFrom]) {
      fromMatch = searchFrom.includes(STATION_ALIASES[trainFrom]) || STATION_ALIASES[trainFrom].includes(searchFrom);
    }
    
    if (!toMatch && STATION_ALIASES[searchTo]) {
      toMatch = trainTo.includes(STATION_ALIASES[searchTo]) || STATION_ALIASES[searchTo].includes(trainTo);
    }
    if (!toMatch && STATION_ALIASES[trainTo]) {
      toMatch = searchTo.includes(STATION_ALIASES[trainTo]) || STATION_ALIASES[trainTo].includes(searchTo);
    }
    
    return fromMatch && toMatch;
  });

  displaySearchResults(matchingTrains, date);
}

function displaySearchResults(trains, travelDate) {
  const container = document.getElementById("search-results-container");
  container.innerHTML = "";

  if (trains.length === 0) {
    container.innerHTML = `
      <div class="card">
        <p style="text-align: center; color: var(--text-secondary);">
          No trains available for this route. Please try different stations.
        </p>
      </div>
    `;
    return;
  }

  trains.forEach((train) => {
    const trainCard = document.createElement("div");
    trainCard.className = "card";
    trainCard.style.marginBottom = "15px";

    // Get seat availability for each class
    const firstClassSeats = train.classes && train.classes["First Class"] !== undefined 
      ? train.classes["First Class"] 
      : 0;
    const acTier1Seats = train.classes && train.classes["AC Tier 1"] !== undefined 
      ? train.classes["AC Tier 1"] 
      : 0;
    const acTier2Seats = train.classes && train.classes["AC Tier 2"] !== undefined 
      ? train.classes["AC Tier 2"] 
      : 0;
    const acTier3Seats = train.classes && train.classes["AC Tier 3"] !== undefined 
      ? train.classes["AC Tier 3"] 
      : 0;

    const hasSeats = firstClassSeats > 0 || acTier1Seats > 0 || acTier2Seats > 0 || acTier3Seats > 0;

    trainCard.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 15px;">
        <div>
          <div style="font-size: 18px; font-weight: bold; color: var(--accent-color); margin-bottom: 5px;">
            ${train.name}
          </div>
          <div style="color: var(--text-secondary); font-size: 14px;">
            ${train.from} → ${train.to}
          </div>
          <div style="color: var(--text-secondary); font-size: 14px; margin-top: 5px;">
             <strong>Dep:</strong> ${train.departureTime || "06:00 AM"} | <strong>Arr:</strong> ${train.arrivalTime || "10:00 PM"}
          </div>
          <div style="color: var(--text-secondary); font-size: 12px; margin-top: 5px;">
            Train ID: ${train.trainId} | Owner: ${train.owner || "Indian Railways"}
          </div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 14px; color: var(--text-secondary);">Travel Date</div>
          <div style="font-size: 16px; font-weight: bold;">${new Date(travelDate).toLocaleDateString()}</div>
        </div>
      </div>

      <div style="border-top: 1px solid var(--border-color); padding-top: 15px; margin-top: 15px;">
        <div style="font-weight: bold; margin-bottom: 10px; color: var(--text-primary);">
          Seat Availability by Class:
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px;">
          ${firstClassSeats > 0 || train.classes ? `
          <div style="background-color: var(--tertiary-dark); padding: 10px; border-radius: 5px;">
            <div style="font-size: 12px; color: var(--text-secondary);">First Class</div>
            <div style="font-size: 18px; font-weight: bold; color: ${firstClassSeats > 0 ? 'var(--success-color)' : 'var(--danger-color)'};">
              ${firstClassSeats > 0 ? firstClassSeats + ' Available' : 'Not Available'}
            </div>
          </div>` : ''}
          ${acTier1Seats > 0 || train.classes ? `
          <div style="background-color: var(--tertiary-dark); padding: 10px; border-radius: 5px;">
            <div style="font-size: 12px; color: var(--text-secondary);">AC Tier 1</div>
            <div style="font-size: 18px; font-weight: bold; color: ${acTier1Seats > 0 ? 'var(--success-color)' : 'var(--danger-color)'};">
              ${acTier1Seats > 0 ? acTier1Seats + ' Available' : 'Not Available'}
            </div>
          </div>` : ''}
          ${acTier2Seats > 0 || train.classes ? `
          <div style="background-color: var(--tertiary-dark); padding: 10px; border-radius: 5px;">
            <div style="font-size: 12px; color: var(--text-secondary);">AC Tier 2</div>
            <div style="font-size: 18px; font-weight: bold; color: ${acTier2Seats > 0 ? 'var(--success-color)' : 'var(--danger-color)'};">
              ${acTier2Seats > 0 ? acTier2Seats + ' Available' : 'Not Available'}
            </div>
          </div>` : ''}
          ${acTier3Seats > 0 || train.classes ? `
          <div style="background-color: var(--tertiary-dark); padding: 10px; border-radius: 5px;">
            <div style="font-size: 12px; color: var(--text-secondary);">AC Tier 3</div>
            <div style="font-size: 18px; font-weight: bold; color: ${acTier3Seats > 0 ? 'var(--success-color)' : 'var(--danger-color)'};">
              ${acTier3Seats > 0 ? acTier3Seats + ' Available' : 'Not Available'}
            </div>
          </div>` : ''}
        </div>
      </div>

      <div style="margin-top: 15px; display: flex; gap: 10px;">
        <button class="btn btn-primary" onclick="proceedToBooking('${train.trainId}', '${travelDate}', '${train.from}', '${train.to}')">
          Proceed to Booking
        </button>
        <button class="btn btn-secondary" onclick="viewTrainDetails('${train.trainId}')">
          View Details
        </button>
      </div>
    `;

    container.appendChild(trainCard);
  });
}

function proceedToBooking(trainId, travelDate, from, to) {
  // Navigate to booking page and pre-fill the form
  navigateTo("book-ticket");
  
  // Pre-fill the booking form
  setTimeout(() => {
    document.getElementById("booking-date").value = travelDate;
    document.getElementById("booking-boarding").value = from;
    document.getElementById("booking-destination").value = to;
    
    // Trigger filter to show available trains
    filterTrainsByRoute();
    
    // Select the train
    setTimeout(() => {
      const trainSelect = document.getElementById("booking-train");
      if (trainSelect) {
        trainSelect.value = trainId;
        updateTrainDetails();
      }
    }, 100);
  }, 100);
}

function viewTrainDetails(trainId) {
  const trains = Storage.getAllTrains();
  const train = trains.find((t) => t.trainId === trainId);
  
  if (!train) {
    showAlert("Train details not found", "danger", "search-alert");
    return;
  }

  const details = `
    Train Name: ${train.name}
    Train ID: ${train.trainId}
    Route: ${train.from} → ${train.to}
    Departure Time: ${train.departureTime || "06:00 AM"}
    Arrival Time: ${train.arrivalTime || "10:00 PM"}
    Owner: ${train.owner || "Indian Railways"}
    Total Seats: ${train.seats || train.numberOfSeats || "N/A"}
    ${train.classes ? `
    Seat Availability:
    - First Class: ${train.classes["First Class"] || 0}
    - AC Tier 1: ${train.classes["AC Tier 1"] || 0}
    - AC Tier 2: ${train.classes["AC Tier 2"] || 0}
    ` : ""}
  `;

  alert(details);
}

function loadFilterOptions() {
  const tickets = Storage.getHistoryByUserId(currentUser.userId);
  const trains = Storage.getAllTrains();
  const trainSelect = document.getElementById("filter-train");

  // Get unique train IDs from tickets
  const uniqueTrainIds = [...new Set(tickets.map(t => t.trainId))];
  
  trainSelect.innerHTML = '<option value="">All Trains</option>';
  
  uniqueTrainIds.forEach(trainId => {
    const train = trains.find(t => t.trainId === trainId);
    if (train) {
      const option = document.createElement("option");
      option.value = trainId;
      option.textContent = `${train.name} (${train.trainId})`;
      trainSelect.appendChild(option);
    }
  });
}

let filteredTickets = null;

function applyFilters() {
  const filterDate = document.getElementById("filter-date").value;
  const filterTrain = document.getElementById("filter-train").value;
  const filterStatus = document.getElementById("filter-status").value;

  let tickets = Storage.getHistoryByUserId(currentUser.userId);

  // Apply filters
  if (filterDate) {
    tickets = tickets.filter(ticket => ticket.travelDate === filterDate);
  }

  if (filterTrain) {
    tickets = tickets.filter(ticket => ticket.trainId === filterTrain);
  }

  if (filterStatus) {
    tickets = tickets.filter(ticket => ticket.status === filterStatus);
  }

  filteredTickets = tickets;
  displayTickets(tickets);
}

function resetFilters() {
  document.getElementById("filter-date").value = "";
  document.getElementById("filter-train").value = "";
  document.getElementById("filter-status").value = "";
  filteredTickets = null;
  loadTickets();
}

function displayTickets(tickets) {
  const container = document.getElementById("tickets-container");

  if (tickets.length === 0) {
    container.innerHTML =
      '<div class="card"><p style="text-align: center; color: var(--text-secondary);">No tickets found matching your filters.</p></div>';
    return;
  }

  const trains = Storage.getAllTrains();
  container.innerHTML = "";

  tickets.forEach((ticket) => {
    const train = trains.find((t) => t.trainId === ticket.trainId);
    const ticketDiv = document.createElement("div");
    ticketDiv.className = "ticket-card";

    const bookingDate = new Date(ticket.bookingDate);
    const travelDate = new Date(ticket.travelDate);

    ticketDiv.innerHTML = `
            <div class="ticket-card-header">
                <div>
                    <div class="ticket-id">Ticket ID: ${ticket.ticketId}</div>
                    <div style="color: var(--text-secondary); font-size: 12px; margin-top: 3px;">Train ID: ${
                      ticket.trainId
                    }</div>
                </div>
                <div class="ticket-status status-confirmed">${
                  ticket.status
                }</div>
            </div>

            <div class="ticket-details">
                <div class="ticket-detail-item">
                    <div class="ticket-detail-label">User ID</div>
                    <div class="ticket-detail-value">${ticket.userId}</div>
                </div>
                <div class="ticket-detail-item">
                    <div class="ticket-detail-label">User Name</div>
                    <div class="ticket-detail-value">${ticket.name}</div>
                </div>
                <div class="ticket-detail-item">
                    <div class="ticket-detail-label">Boarding Station</div>
                    <div class="ticket-detail-value">${
                      ticket.boardingStation
                    }</div>
                </div>
                <div class="ticket-detail-item">
                    <div class="ticket-detail-label">Destination Station</div>
                    <div class="ticket-detail-value">${
                      ticket.destinationStation
                    }</div>
                </div>
                <div class="ticket-detail-item">
                    <div class="ticket-detail-label">Boarding Date</div>
                    <div class="ticket-detail-value">${travelDate.toLocaleDateString()}</div>
                </div>
                <div class="ticket-detail-item">
                    <div class="ticket-detail-label">Boarding Time</div>
                    <div class="ticket-detail-value">${train ? (train.departureTime || "06:00 AM") : "06:00 AM"}</div>
                </div>
                <div class="ticket-detail-item">
                    <div class="ticket-detail-label">Arrival Date</div>
                    <div class="ticket-detail-value">${new Date(
                      new Date(ticket.travelDate).getTime() +
                        24 * 60 * 60 * 1000
                    ).toLocaleDateString()}</div>
                </div>
                <div class="ticket-detail-item">
                    <div class="ticket-detail-label">Arrival Time</div>
                    <div class="ticket-detail-value">${train ? (train.arrivalTime || "10:00 PM") : "10:00 PM"}</div>
                </div>
                <div class="ticket-detail-item">
                    <div class="ticket-detail-label">Number of Tickets</div>
                    <div class="ticket-detail-value">${ticket.quantity}</div>
                </div>
                <div class="ticket-detail-item">
                    <div class="ticket-detail-label">Ticket Category</div>
                    <div class="ticket-detail-value">${ticket.category}</div>
                </div>
            </div>

            <div class="ticket-actions">
                ${ticket.status !== 'Cancelled' ? 
                `<button class="btn btn-danger btn-small" onclick="openCancelModal('${ticket.ticketId}')">Cancel Ticket</button>` 
                : '<span style="color: var(--danger-color); font-size: 14px; font-weight: bold;">Cancelled</span>'}
            </div>
        `;

    container.appendChild(ticketDiv);
  });
}

function quickSearchTrains() {
  const from = document.getElementById('quick-search-from').value.trim();
  const to = document.getElementById('quick-search-to').value.trim();
  
  if (!from || !to) {
    showAlert('Please enter both origin and destination', 'danger', 'alert-message');
    return;
  }
  
  if (from === to) {
    showAlert('Origin and destination must be different', 'danger', 'alert-message');
    return;
  }
  
  // Navigate to train search and set values
  navigateTo('train-search');
  setTimeout(() => {
    document.getElementById('search-origin').value = from;
    document.getElementById('search-destination').value = to;
    document.getElementById('search-date').value = getCurrentDate();
    handleTrainSearch({ preventDefault: () => {} });
  }, 100);
}

function switchQuickSearchStations() {
  const from = document.getElementById('quick-search-from');
  const to = document.getElementById('quick-search-to');
  const temp = from.value;
  from.value = to.value;
  to.value = temp;
}

function loadRecentBookings() {
  const tickets = Storage.getTicketsByUserId(currentUser.userId);
  const container = document.getElementById('recent-bookings-container');
  
  if (!container) return;
  
  // Sort by booking date (most recent first)
  const recentTickets = tickets
    .sort((a, b) => new Date(b.bookingDate) - new Date(a.bookingDate))
    .slice(0, 5);
  
  if (recentTickets.length === 0) {
    container.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 20px;">No recent bookings</p>';
    return;
  }
  
  const trains = Storage.getAllTrains();
  container.innerHTML = recentTickets.map(ticket => {
    const train = trains.find(t => t.trainId === ticket.trainId);
    const travelDate = new Date(ticket.travelDate).toLocaleDateString();
    
    return `
      <div style="padding: 15px; border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center;">
        <div>
          <div style="font-weight: bold; color: var(--accent-color);">${train ? train.name : ticket.trainId}</div>
          <div style="font-size: 14px; color: var(--text-secondary); margin-top: 5px;">
            ${ticket.boardingStation} → ${ticket.destinationStation}
          </div>
          <div style="font-size: 12px; color: var(--text-secondary); margin-top: 3px;">
            ${travelDate} • ${ticket.category} • ${ticket.quantity} ticket(s)
          </div>
        </div>
        <div>
          <span style="padding: 5px 10px; background-color: rgba(40, 167, 69, 0.15); color: var(--success-color); border-radius: 3px; font-size: 12px;">
            ${ticket.status}
          </span>
        </div>
      </div>
    `;
  }).join('');
}

function loadPopularRoutes() {
  const trains = Storage.getAllTrains();
  const container = document.getElementById('popular-routes-container');
  console.log(trains);
  console.log("\n");
  console.log(container,"container");
  if (!container) return;
  
  // Count route popularity
  const routeCount = {};
  trains.forEach(train => {
    const route = `${train.from} → ${train.to}`;
    routeCount[route] = (routeCount[route] || 0) + 1;
  });
  
  // Get top 6 popular routes
  const popularRoutes = Object.entries(routeCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  
  if (popularRoutes.length === 0) {
    container.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 20px;">No routes available</p>';
    return;
  }
  
  container.innerHTML = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;">
      ${popularRoutes.map(([route, count]) => `
        <div style="padding: 15px; background-color: var(--tertiary-dark); border-radius: 5px; border: 1px solid var(--border-color); cursor: pointer; transition: all 0.3s;"
             onclick="setQuickSearchRoute('${route}')"
             onmouseover="this.style.borderColor='var(--accent-color)'; this.style.transform='translateY(-2px)'"
             onmouseout="this.style.borderColor='var(--border-color)'; this.style.transform='translateY(0)'">
          <div style="font-weight: bold; color: var(--accent-color); margin-bottom: 5px;">${route}</div>
          <div style="font-size: 12px; color: var(--text-secondary);">${count} train(s) available</div>
        </div>
      `).join('')}
    </div>
  `;
}

function setQuickSearchRoute(route) {
  const [from, to] = route.split(' → ');
  document.getElementById('quick-search-from').value = from.trim();
  document.getElementById('quick-search-to').value = to.trim();
  quickSearchTrains();
}

function handleLogout() {
  if (confirm("Are you sure you want to logout?")) {
    Storage.logout();
    window.location.href = "index.html";
  }
}
