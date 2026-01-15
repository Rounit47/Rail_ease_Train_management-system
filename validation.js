// Validation Functions
const Validations = {
  // Validate Username - only letters, min 6 chars, not null
  validateUsername: function (username) {
    if (!username || username.trim() === "") {
      return { valid: false, message: "Username is required" };
    }
    if (username.length < 6) {
      return {
        valid: false,
        message: "Username must be at least 6 characters long",
      };
    }
    if (!/^[a-zA-Z\s]+$/.test(username)) {
      return { valid: false, message: "Username should only contain letters" };
    }
    return { valid: true };
  },

  // Validate Password - min 8 chars, 1 special char, 1 number, 1 uppercase, not null
  validatePassword: function (password) {
    if (!password || password.trim() === "") {
      return { valid: false, message: "Password is required" };
    }
    if (password.length < 8) {
      return {
        valid: false,
        message: "Password must be at least 8 characters long",
      };
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      return {
        valid: false,
        message: "Password must contain at least 1 special character",
      };
    }
    if (!/[0-9]/.test(password)) {
      return {
        valid: false,
        message: "Password must contain at least 1 number",
      };
    }
    if (!/[A-Z]/.test(password)) {
      return {
        valid: false,
        message: "Password must contain at least 1 uppercase letter",
      };
    }
    return { valid: true };
  },

  // Validate Confirm Password
  validateConfirmPassword: function (password, confirmPassword) {
    if (!confirmPassword || confirmPassword.trim() === "") {
      return { valid: false, message: "Confirm password is required" };
    }
    if (password !== confirmPassword) {
      return { valid: false, message: "Passwords do not match" };
    }
    return { valid: true };
  },

  // Validate Email
  validateEmail: function (email) {
    if (!email || email.trim() === "") {
      return { valid: false, message: "Email is required" };
    }
    if (!email.includes("@")) {
      return { valid: false, message: "Email must contain @ symbol" };
    }
    const parts = email.split("@");
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      return { valid: false, message: "Invalid email format" };
    }
    if (!parts[1].includes(".")) {
      return {
        valid: false,
        message: "Email must contain a domain (e.g., gmail.com)",
      };
    }
    return { valid: true };
  },

  // Validate Mobile Number - 10 digits, no alphabets
  validateMobile: function (mobile) {
    if (!mobile || mobile.trim() === "") {
      return { valid: false, message: "Mobile number is required" };
    }
    // Must be exactly 10 digits and start with 6-9
    if (!/^[6-9][0-9]{9}$/.test(mobile.replace(/\s/g, ""))) {
      return {
        valid: false,
        message: "Mobile number must be 10 digits and start with 6-9",
      };
    }

    // Check if all digits are the same
    if (/^(\d)\1{9}$/.test(mobile.replace(/\s/g, ""))) {
      return {
        valid: false,
        message: "Mobile number cannot have all digits the same",
      };
    }

    return { valid: true };
  },

  // Validate Aadhar Number
  validateAadhar: function (aadhar) {
    if (!aadhar || aadhar.trim() === "") {
      return { valid: false, message: "Aadhar number is required" };
    }
    const cleanAadhar = aadhar.replace(/\s/g, "");
    if (!/^\d+$/.test(cleanAadhar)) {
      return { valid: false, message: "Aadhar must contain only numbers" };
    }
    if (cleanAadhar.length !== 12) {
      return { valid: false, message: "Aadhar number must be exactly 12 digits" };
    }
    // Check if all digits are the same
    if (/^(\d)\1{9}$/.test(cleanAadhar)) {
      return {
        valid: false,
        message: "Aadhar number cannot have all digits the same",
      };
    }
    return { valid: true };
  },

  // Validate Login Username
  validateLoginUsername: function (username) {
    if (!username || username.trim() === "") {
      return { valid: false, message: "Username is required" };
    }
    return { valid: true };
  },

  // Validate Login Password
  validateLoginPassword: function (password) {
    if (!password || password.trim() === "") {
      return { valid: false, message: "Password is required" };
    }
    return { valid: true };
  },

  // Validate non-null fields
  validateNotNull: function (value, fieldName) {
    if (!value || value.toString().trim() === "") {
      return { valid: false, message: `${fieldName} is required` };
    }
    return { valid: true };
  },

  // Validate train availability for route
  validateTrainForRoute: function (trainId, fromStation, toStation, category) {
    if (!trainId) {
      return { valid: false, message: "Train selection is required" };
    }

    const trains = JSON.parse(localStorage.getItem("trains") || "[]");
    const selectedTrain = trains.find((t) => t.trainId === trainId);

    if (!selectedTrain) {
      return { valid: false, message: "Invalid train selected" };
    }

    // Ensure route properties exist before comparing
    if (
      !selectedTrain.from ||
      !selectedTrain.to ||
      selectedTrain.from.toLowerCase() !== fromStation.toLowerCase() ||
      selectedTrain.to.toLowerCase() !== toStation.toLowerCase()
    ) {
      return {
        valid: false,
        message: "Selected train does not match the route",
      };
    }

    // Ensure classes structure exists
    if (
      !category ||
      !selectedTrain.classes ||
      selectedTrain.classes[category] === undefined
    ) {
      return {
        valid: false,
        message: "Invalid ticket category for this train",
      };
    }

    if (selectedTrain.classes[category] === 0) {
      return {
        valid: false,
        message: `No ${category} seats available on this train`,
      };
    }

    return { valid: true };
  },

  // Get available trains for route
  getTrainsForRoute: function (fromStation, toStation) {
    if (!fromStation || !toStation) {
      return [];
    }

    const trains = JSON.parse(localStorage.getItem("trains") || "[]");
    return trains.filter(
      (train) =>
        train.from.toLowerCase() === fromStation.toLowerCase() &&
        train.to.toLowerCase() === toStation.toLowerCase()
    );
  },

  // Simple route-only validator: checks train exists and its from/to match the route
  isTrainOnRoute: function (trainId, fromStation, toStation) {
    if (!trainId) {
      return { valid: false, message: "Train selection is required" };
    }

    const trains = JSON.parse(localStorage.getItem("trains") || "[]");
    const selectedTrain = trains.find((t) => t.trainId === trainId);

    if (!selectedTrain) {
      return { valid: false, message: "Invalid train selected" };
    }

    if (!selectedTrain.from || !selectedTrain.to) {
      return { valid: false, message: "Train route information missing" };
    }

    if (
      selectedTrain.from.toLowerCase() !== fromStation.toLowerCase() ||
      selectedTrain.to.toLowerCase() !== toStation.toLowerCase()
    ) {
      return {
        valid: false,
        message: "Selected train does not match the route",
      };
    }

    return { valid: true };
  },
};

// Show Error Message
function showFieldError(fieldId, message) {
  const field = document.getElementById(fieldId);
  if (field) {
    field.closest(".form-group").classList.add("error");
    field.closest(".form-group").querySelector(".error-message").textContent =
      message;
  }
}

// Clear Error Message
function clearFieldError(fieldId) {
  const field = document.getElementById(fieldId);
  if (field) {
    field.closest(".form-group").classList.remove("error");
    field.closest(".form-group").querySelector(".error-message").textContent =
      "";
  }
}

// Clear All Errors
function clearAllErrors(formId) {
  const form = document.getElementById(formId);
  if (form) {
    const errorElements = form.querySelectorAll(".form-group.error");
    errorElements.forEach((element) => element.classList.remove("error"));
  }
}

// Show Alert Message
function showAlert(message, type = "success", elementId = "alert-message") {
  const alertElement = document.getElementById(elementId);
  if (alertElement) {
    alertElement.className = `alert alert-${type} show`;
    alertElement.textContent = message;
    setTimeout(() => {
      alertElement.classList.remove("show");
    }, 4000);
  }
}

// Local Storage Management
const Storage = {
  saveUser: function (user) {
    localStorage.setItem(
      "users",
      JSON.stringify([
        ...JSON.parse(localStorage.getItem("users") || "[]"),
        user,
      ])
    );
  },

  getUser: function (username) {
    const users = JSON.parse(localStorage.getItem("users") || "[]");
    return users.find((u) => u.username === username);
  },

  getUserByUserId: function (userId) {
    const users = JSON.parse(localStorage.getItem("users") || "[]");
    return users.find((u) => u.userId === userId);
  },

  updateUser: function (userId, updatedData) {
    let users = JSON.parse(localStorage.getItem("users") || "[]");
    users = users.map((u) =>
      u.userId === userId ? { ...u, ...updatedData } : u
    );
    localStorage.setItem("users", JSON.stringify(users));
  },

  deleteUser: function (userId) {
    let users = JSON.parse(localStorage.getItem("users") || "[]");
    users = users.filter((u) => u.userId !== userId);
    localStorage.setItem("users", JSON.stringify(users));
  },

  getCurrentUser: function () {
    return JSON.parse(sessionStorage.getItem("currentUser") || "null");
  },

  setCurrentUser: function (user) {
    sessionStorage.setItem("currentUser", JSON.stringify(user));
  },

  logout: function () {
    sessionStorage.removeItem("currentUser");
  },

  // Ticket Management
  saveTicket: function (ticket) {
    const tickets = JSON.parse(localStorage.getItem("tickets") || "[]");
    tickets.push(ticket);
    localStorage.setItem("tickets", JSON.stringify(tickets));
  },

  getTicketsByUserId: function (userId) {
    const tickets = JSON.parse(localStorage.getItem("tickets") || "[]");
    return tickets.filter((t) => t.userId === userId);
  },

  getHistoryByUserId: function (userId) {
    const tickets = JSON.parse(localStorage.getItem("tickets") || "[]");
    const cancelled = JSON.parse(localStorage.getItem("cancelledTickets") || "[]");
    const all = [...tickets, ...cancelled];
    return all.filter((t) => t.userId === userId).sort((a, b) => new Date(b.bookingDate) - new Date(a.bookingDate));
  },

  updateTicket: function (ticketId, updatedData) {
    let tickets = JSON.parse(localStorage.getItem("tickets") || "[]");
    tickets = tickets.map((t) =>
      t.ticketId === ticketId ? { ...t, ...updatedData } : t
    );
    localStorage.setItem("tickets", JSON.stringify(tickets));
  },

  deleteTicket: function (ticketId) {
    let tickets = JSON.parse(localStorage.getItem("tickets") || "[]");
    const ticketToCancel = tickets.find((t) => t.ticketId === ticketId);

    if (ticketToCancel) {
      // Add to cancelled tickets
      const cancelledTickets = JSON.parse(localStorage.getItem("cancelledTickets") || "[]");
      // Add cancellation date
      ticketToCancel.cancellationDate = new Date().toISOString();
      ticketToCancel.status = "Cancelled";
      cancelledTickets.push(ticketToCancel);
      localStorage.setItem("cancelledTickets", JSON.stringify(cancelledTickets));

      // Remove from active tickets
      tickets = tickets.filter((t) => t.ticketId !== ticketId);
      localStorage.setItem("tickets", JSON.stringify(tickets));
    }
  },

  getAllTickets: function () {
    return JSON.parse(localStorage.getItem("tickets") || "[]");
  },

  // Train Management
  saveTrain: function (train) {
    const trains = JSON.parse(localStorage.getItem("trains") || "[]");
    // Ensure train has a stable trainId
    if (!train.trainId) {
      train.trainId = train.id || generateId("TRAIN");
    }
    trains.push(train);
    localStorage.setItem("trains", JSON.stringify(trains));
  },

  getAllTrains: function () {
    // Normalize train objects to always include `trainId` (in-memory only, don't persist)
    const raw = JSON.parse(localStorage.getItem("trains") || "[]");
    return raw.map((t) => {
      // Ensure trainId exists for consistency
      if (!t.trainId) {
        t.trainId =
          t.id ||
          `TRAIN${Date.now()}${Math.random().toString(36).substr(2, 5)}`;
      }
      // Backfill missing times for existing data
      if (!t.departureTime) t.departureTime = "06:00 AM";
      if (!t.arrivalTime) t.arrivalTime = "10:00 PM";
      return t;
    });
  },

  deleteTrain: function (trainId) {
    let trains = JSON.parse(localStorage.getItem("trains") || "[]");
    trains = trains.filter((t) => t.trainId !== trainId);
    localStorage.setItem("trains", JSON.stringify(trains));
  },

  // Initialize with sample data
  initialize: function () {
    if (!localStorage.getItem("users")) {
      localStorage.setItem("users", JSON.stringify([]));
    }
    if (!localStorage.getItem("tickets")) {
      localStorage.setItem("tickets", JSON.stringify([]));
    }
    if (!localStorage.getItem("trains")) {
      const sampleTrains = [
        // Delhi Routes
        { trainId: "TR001", name: "Rajdhani Express (12951)", seats: 450, from: "New Delhi", to: "Mumbai Central", departureTime: "16:30", arrivalTime: "08:35", owner: "Indian Railways", classes: { "First Class": 50, "AC Tier 1": 120, "AC Tier 2": 180, "AC Tier 3": 100 } },
        { trainId: "TR002", name: "Shatabdi Express (12001)", seats: 400, from: "New Delhi", to: "Bhopal", departureTime: "06:00", arrivalTime: "14:30", owner: "Indian Railways", classes: { "First Class": 40, "AC Tier 1": 180, "AC Tier 2": 180 } },
        { trainId: "TR003", name: "Duronto Express (12259)", seats: 500, from: "New Delhi", to: "Bangalore", departureTime: "20:10", arrivalTime: "06:45", owner: "Indian Railways", classes: { "First Class": 30, "AC Tier 1": 100, "AC Tier 2": 200, "AC Tier 3": 170 } },
        { trainId: "TR004", name: "Garib Rath (12213)", seats: 600, from: "New Delhi", to: "Pune", departureTime: "15:20", arrivalTime: "11:05", owner: "Indian Railways", classes: { "AC Tier 2": 300, "AC Tier 3": 300 } },
        { trainId: "TR005", name: "Humsafar Express (12237)", seats: 550, from: "New Delhi", to: "Ahmedabad", departureTime: "13:05", arrivalTime: "05:15", owner: "Indian Railways", classes: { "AC Tier 2": 220, "AC Tier 3": 330 } },
        { trainId: "TR006", name: "Tejas Express (12049)", seats: 350, from: "New Delhi", to: "Lucknow", departureTime: "15:40", arrivalTime: "22:05", owner: "Indian Railways", classes: { "First Class": 50, "AC Tier 1": 150, "AC Tier 2": 150 } },
        { trainId: "TR007", name: "Rajdhani Express (12953)", seats: 450, from: "New Delhi", to: "Howrah", departureTime: "16:55", arrivalTime: "09:55", owner: "Indian Railways", classes: { "First Class": 50, "AC Tier 1": 120, "AC Tier 2": 180, "AC Tier 3": 100 } },
        { trainId: "TR008", name: "Shatabdi Express (12002)", seats: 400, from: "New Delhi", to: "Chandigarh", departureTime: "07:20", arrivalTime: "10:45", owner: "Indian Railways", classes: { "First Class": 40, "AC Tier 1": 180, "AC Tier 2": 180 } },

        // Mumbai Routes
        { trainId: "TR009", name: "Rajdhani Express (12952)", seats: 450, from: "Mumbai Central", to: "New Delhi", departureTime: "17:00", arrivalTime: "08:32", owner: "Indian Railways", classes: { "First Class": 50, "AC Tier 1": 120, "AC Tier 2": 180, "AC Tier 3": 100 } },
        { trainId: "TR010", name: "Shatabdi Express (12009)", seats: 400, from: "Mumbai Central", to: "Ahmedabad", departureTime: "06:20", arrivalTime: "12:45", owner: "Indian Railways", classes: { "First Class": 40, "AC Tier 1": 180, "AC Tier 2": 180 } },
        { trainId: "TR011", name: "Duronto Express (12260)", seats: 500, from: "Mumbai Central", to: "Bangalore", departureTime: "23:15", arrivalTime: "17:45", owner: "Indian Railways", classes: { "First Class": 30, "AC Tier 1": 100, "AC Tier 2": 200, "AC Tier 3": 170 } },
        { trainId: "TR012", name: "Garib Rath (12214)", seats: 600, from: "Mumbai Central", to: "Pune", departureTime: "18:45", arrivalTime: "22:10", owner: "Indian Railways", classes: { "AC Tier 2": 300, "AC Tier 3": 300 } },
        { trainId: "TR013", name: "Humsafar Express (12238)", seats: 550, from: "Mumbai Central", to: "Chennai", departureTime: "14:10", arrivalTime: "13:30", owner: "Indian Railways", classes: { "AC Tier 2": 220, "AC Tier 3": 330 } },
        { trainId: "TR014", name: "Tejas Express (12050)", seats: 350, from: "Mumbai Central", to: "Goa", departureTime: "05:50", arrivalTime: "14:30", owner: "Indian Railways", classes: { "First Class": 50, "AC Tier 1": 150, "AC Tier 2": 150 } },
        { trainId: "TR015", name: "Konkan Kanya Express (10111)", seats: 500, from: "Mumbai Central", to: "Mangalore", departureTime: "23:05", arrivalTime: "14:30", owner: "Indian Railways", classes: { "First Class": 30, "AC Tier 1": 80, "AC Tier 2": 200, "AC Tier 3": 190 } },
        { trainId: "TR016", name: "Deccan Express (11007)", seats: 600, from: "Mumbai Central", to: "Pune", departureTime: "07:00", arrivalTime: "11:05", owner: "Indian Railways", classes: { "AC Tier 2": 250, "AC Tier 3": 350 } },

        // Bangalore Routes
        { trainId: "TR017", name: "Shatabdi Express (12007)", seats: 400, from: "Bangalore", to: "Chennai", departureTime: "06:00", arrivalTime: "11:00", owner: "Indian Railways", classes: { "First Class": 40, "AC Tier 1": 180, "AC Tier 2": 180 } },
        { trainId: "TR018", name: "Rajdhani Express (22691)", seats: 450, from: "Bangalore", to: "New Delhi", departureTime: "20:00", arrivalTime: "05:55", owner: "Indian Railways", classes: { "First Class": 50, "AC Tier 1": 120, "AC Tier 2": 180, "AC Tier 3": 100 } },
        { trainId: "TR019", name: "Duronto Express (12259)", seats: 500, from: "Bangalore", to: "Mumbai Central", departureTime: "22:15", arrivalTime: "16:40", owner: "Indian Railways", classes: { "First Class": 30, "AC Tier 1": 100, "AC Tier 2": 200, "AC Tier 3": 170 } },
        { trainId: "TR020", name: "Humsafar Express (22625)", seats: 550, from: "Bangalore", to: "Hyderabad", departureTime: "13:30", arrivalTime: "04:30", owner: "Indian Railways", classes: { "AC Tier 2": 220, "AC Tier 3": 330 } },
        { trainId: "TR021", name: "Brindavan Express (12640)", seats: 600, from: "Bangalore", to: "Chennai", departureTime: "15:10", arrivalTime: "21:05", owner: "Indian Railways", classes: { "AC Tier 2": 250, "AC Tier 3": 350 } },
        { trainId: "TR022", name: "Karnataka Express (12627)", seats: 500, from: "Bangalore", to: "New Delhi", departureTime: "19:20", arrivalTime: "09:00", owner: "Indian Railways", classes: { "First Class": 30, "AC Tier 1": 80, "AC Tier 2": 200, "AC Tier 3": 190 } },

        // Chennai Routes
        { trainId: "TR023", name: "Shatabdi Express (12007)", seats: 400, from: "Chennai", to: "Bangalore", departureTime: "17:30", arrivalTime: "22:25", owner: "Indian Railways", classes: { "First Class": 40, "AC Tier 1": 180, "AC Tier 2": 180 } },
        { trainId: "TR024", name: "Rajdhani Express (12443)", seats: 450, from: "Chennai", to: "New Delhi", departureTime: "06:05", arrivalTime: "10:40", owner: "Indian Railways", classes: { "First Class": 50, "AC Tier 1": 120, "AC Tier 2": 180, "AC Tier 3": 100 } },
        { trainId: "TR025", name: "Humsafar Express (22625)", seats: 550, from: "Chennai", to: "Mumbai Central", departureTime: "08:10", arrivalTime: "11:50", owner: "Indian Railways", classes: { "AC Tier 2": 220, "AC Tier 3": 330 } },
        { trainId: "TR026", name: "Brindavan Express (12640)", seats: 600, from: "Chennai", to: "Bangalore", departureTime: "07:50", arrivalTime: "13:50", owner: "Indian Railways", classes: { "AC Tier 2": 250, "AC Tier 3": 350 } },
        { trainId: "TR027", name: "Coromandel Express (12841)", seats: 500, from: "Chennai", to: "Howrah", departureTime: "07:00", arrivalTime: "10:30", owner: "Indian Railways", classes: { "First Class": 30, "AC Tier 1": 80, "AC Tier 2": 200, "AC Tier 3": 190 } },
        { trainId: "TR028", name: "Pallavan Express (12601)", seats: 450, from: "Chennai", to: "Mysore", departureTime: "15:45", arrivalTime: "23:55", owner: "Indian Railways", classes: { "First Class": 40, "AC Tier 1": 100, "AC Tier 2": 160, "AC Tier 3": 150 } },

        // Kolkata/Howrah Routes (adding both names for better search)
        { trainId: "TR029", name: "Rajdhani Express (12301)", seats: 450, from: "Howrah", to: "New Delhi", departureTime: "16:50", arrivalTime: "10:00", owner: "Indian Railways", classes: { "First Class": 50, "AC Tier 1": 120, "AC Tier 2": 180, "AC Tier 3": 100 } },
        { trainId: "TR029B", name: "Rajdhani Express (12301)", seats: 450, from: "Kolkata", to: "New Delhi", departureTime: "16:50", arrivalTime: "10:00", owner: "Indian Railways", classes: { "First Class": 50, "AC Tier 1": 120, "AC Tier 2": 180, "AC Tier 3": 100 } },
        { trainId: "TR030", name: "Shatabdi Express (12019)", seats: 400, from: "Howrah", to: "Ranchi", departureTime: "06:05", arrivalTime: "13:15", owner: "Indian Railways", classes: { "First Class": 40, "AC Tier 1": 180, "AC Tier 2": 180 } },
        { trainId: "TR030B", name: "Shatabdi Express (12019)", seats: 400, from: "Kolkata", to: "Ranchi", departureTime: "06:05", arrivalTime: "13:15", owner: "Indian Railways", classes: { "First Class": 40, "AC Tier 1": 180, "AC Tier 2": 180 } },
        { trainId: "TR031", name: "Duronto Express (12259)", seats: 500, from: "Howrah", to: "Bangalore", departureTime: "10:50", arrivalTime: "16:00", owner: "Indian Railways", classes: { "First Class": 30, "AC Tier 1": 100, "AC Tier 2": 200, "AC Tier 3": 170 } },
        { trainId: "TR031B", name: "Duronto Express (12259)", seats: 500, from: "Kolkata", to: "Bangalore", departureTime: "10:50", arrivalTime: "16:00", owner: "Indian Railways", classes: { "First Class": 30, "AC Tier 1": 100, "AC Tier 2": 200, "AC Tier 3": 170 } },
        { trainId: "TR032", name: "Coromandel Express (12841)", seats: 500, from: "Howrah", to: "Chennai", departureTime: "14:50", arrivalTime: "17:15", owner: "Indian Railways", classes: { "First Class": 30, "AC Tier 1": 80, "AC Tier 2": 200, "AC Tier 3": 190 } },
        { trainId: "TR032B", name: "Coromandel Express (12841)", seats: 500, from: "Kolkata", to: "Chennai", departureTime: "14:50", arrivalTime: "17:15", owner: "Indian Railways", classes: { "First Class": 30, "AC Tier 1": 80, "AC Tier 2": 200, "AC Tier 3": 190 } },

        // Hyderabad Routes
        { trainId: "TR033", name: "Shatabdi Express (12077)", seats: 400, from: "Hyderabad", to: "Bangalore", departureTime: "05:45", arrivalTime: "14:20", owner: "Indian Railways", classes: { "First Class": 40, "AC Tier 1": 180, "AC Tier 2": 180 } },
        { trainId: "TR034", name: "Rajdhani Express (12701)", seats: 450, from: "Hyderabad", to: "New Delhi", departureTime: "06:50", arrivalTime: "10:25", owner: "Indian Railways", classes: { "First Class": 50, "AC Tier 1": 120, "AC Tier 2": 180, "AC Tier 3": 100 } },
        { trainId: "TR035", name: "Humsafar Express (22625)", seats: 550, from: "Hyderabad", to: "Bangalore", departureTime: "21:00", arrivalTime: "07:30", owner: "Indian Railways", classes: { "AC Tier 2": 220, "AC Tier 3": 330 } },
        { trainId: "TR036", name: "Charminar Express (12759)", seats: 500, from: "Hyderabad", to: "Chennai", departureTime: "18:00", arrivalTime: "07:50", owner: "Indian Railways", classes: { "First Class": 30, "AC Tier 1": 80, "AC Tier 2": 200, "AC Tier 3": 190 } },

        // Pune Routes
        { trainId: "TR037", name: "Shatabdi Express (12009)", seats: 400, from: "Pune", to: "Mumbai Central", departureTime: "17:55", arrivalTime: "21:15", owner: "Indian Railways", classes: { "First Class": 40, "AC Tier 1": 180, "AC Tier 2": 180 } },
        { trainId: "TR038", name: "Garib Rath (12213)", seats: 600, from: "Pune", to: "New Delhi", departureTime: "11:10", arrivalTime: "07:35", owner: "Indian Railways", classes: { "AC Tier 2": 300, "AC Tier 3": 300 } },
        { trainId: "TR039", name: "Deccan Express (11007)", seats: 600, from: "Pune", to: "Mumbai Central", departureTime: "15:15", arrivalTime: "19:05", owner: "Indian Railways", classes: { "AC Tier 2": 250, "AC Tier 3": 350 } },

        // Ahmedabad Routes
        { trainId: "TR040", name: "Shatabdi Express (12009)", seats: 400, from: "Ahmedabad", to: "Mumbai Central", departureTime: "14:40", arrivalTime: "21:20", owner: "Indian Railways", classes: { "First Class": 40, "AC Tier 1": 180, "AC Tier 2": 180 } },
        { trainId: "TR041", name: "Humsafar Express (12237)", seats: 550, from: "Ahmedabad", to: "New Delhi", departureTime: "13:40", arrivalTime: "06:15", owner: "Indian Railways", classes: { "AC Tier 2": 220, "AC Tier 3": 330 } },
        { trainId: "TR042", name: "Rajdhani Express (12953)", seats: 450, from: "Ahmedabad", to: "Mumbai Central", departureTime: "05:00", arrivalTime: "11:35", owner: "Indian Railways", classes: { "First Class": 50, "AC Tier 1": 120, "AC Tier 2": 180, "AC Tier 3": 100 } },

        // Additional Popular Routes
        { trainId: "TR043", name: "Tejas Express (12049)", seats: 350, from: "Lucknow", to: "New Delhi", departureTime: "06:10", arrivalTime: "12:25", owner: "Indian Railways", classes: { "First Class": 50, "AC Tier 1": 150, "AC Tier 2": 150 } },
        { trainId: "TR044", name: "Shatabdi Express (12001)", seats: 400, from: "Bhopal", to: "New Delhi", departureTime: "14:55", arrivalTime: "23:30", owner: "Indian Railways", classes: { "First Class": 40, "AC Tier 1": 180, "AC Tier 2": 180 } },
        { trainId: "TR045", name: "Tejas Express (12050)", seats: 350, from: "Goa", to: "Mumbai Central", departureTime: "12:25", arrivalTime: "23:45", owner: "Indian Railways", classes: { "First Class": 50, "AC Tier 1": 150, "AC Tier 2": 150 } },
        { trainId: "TR046", name: "Konkan Kanya Express (10111)", seats: 500, from: "Mangalore", to: "Mumbai Central", departureTime: "14:15", arrivalTime: "06:25", owner: "Indian Railways", classes: { "First Class": 30, "AC Tier 1": 80, "AC Tier 2": 200, "AC Tier 3": 190 } },
        { trainId: "TR047", name: "Pallavan Express (12601)", seats: 450, from: "Mysore", to: "Chennai", departureTime: "06:00", arrivalTime: "13:30", owner: "Indian Railways", classes: { "First Class": 40, "AC Tier 1": 100, "AC Tier 2": 160, "AC Tier 3": 150 } },
        { trainId: "TR048", name: "Shatabdi Express (12019)", seats: 400, from: "Ranchi", to: "Howrah", departureTime: "13:45", arrivalTime: "21:10", owner: "Indian Railways", classes: { "First Class": 40, "AC Tier 1": 180, "AC Tier 2": 180 } },
        { trainId: "TR049", name: "Charminar Express (12759)", seats: 500, from: "Chennai", to: "Hyderabad", departureTime: "18:10", arrivalTime: "08:15", owner: "Indian Railways", classes: { "First Class": 30, "AC Tier 1": 80, "AC Tier 2": 200, "AC Tier 3": 190 } },
        { trainId: "TR050", name: "Karnataka Express (12627)", seats: 500, from: "New Delhi", to: "Bangalore", departureTime: "21:15", arrivalTime: "13:40", owner: "Indian Railways", classes: { "First Class": 30, "AC Tier 1": 80, "AC Tier 2": 200, "AC Tier 3": 190 } },
      ];
      localStorage.setItem("trains", JSON.stringify(sampleTrains));
    }
  },
};

// Initialize storage when script loads
Storage.initialize();



function generateId(prefix = "ID") {
  // For trains, generate sequential IDs matching existing trains (e.g., TR001, TR002)
  try {
    if (prefix && prefix.toUpperCase() === "TRAIN") {
      const trains = JSON.parse(localStorage.getItem("trains") || "[]");
      let maxNum = 0;
      trains.forEach((t) => {
        const id = t.trainId || t.id || "";
        const m = id.match(/(\d+)$/);
        if (m) {
          const n = parseInt(m[1], 10);
          if (!isNaN(n) && n > maxNum) maxNum = n;
        }
      });
      const next = maxNum + 1;
      const padded = String(next).padStart(3, "0");
      return `TR${padded}`;
    }
  } catch (e) {
    // Fallback to default behavior on any error
    console.warn("generateId(train) fallback:", e);
  }

  return `${prefix}${Math.random().toString(26).substr(2, 9)}`;
}

function formatDate(date) {
  if (!date) return "";
  const d = new Date(date);
  return d.toLocaleDateString() + " " + d.toLocaleTimeString();
}

function getCurrentDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
