// ==========================================================================
// FRONTEND STATE MANAGEMENT & INITIALIZATION
// ==========================================================================
const state = {
  activeSection: 'booking',
  searchParams: { source: '', destination: '', date: '' },
  selectedTrain: null,
  selectedClass: '',
  selectedSeat: null,
  currentUser: null
};

// DOM Elements
const sections = {
  booking: document.getElementById('section-booking'),
  bookings: document.getElementById('section-bookings'),
  admin: document.getElementById('section-admin')
};

const navButtons = {
  booking: document.getElementById('nav-book-btn'),
  bookings: document.getElementById('nav-bookings-btn'),
  admin: document.getElementById('nav-admin-btn')
};

// Initial Setup on DOM Load
document.addEventListener('DOMContentLoaded', () => {
  setupAuthentication();
  setupNavigation();
  setupSearchForm();
  setupSeatSelector();
  setupCheckoutForm();
  setupPassengerLookup();
  setupAdminDashboard();
  setupModalActions();
  
  // Set default search date to tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateStr = tomorrow.toISOString().split('T')[0];
  document.getElementById('search-date').value = dateStr;
});

// ==========================================================================
// TOAST NOTIFICATION UTILITY
// ==========================================================================
function showToast(title, message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let icon = 'fa-circle-info';
  if (type === 'success') icon = 'fa-circle-check';
  if (type === 'error') icon = 'fa-triangle-exclamation';

  toast.innerHTML = `
    <i class="fa-solid ${icon}"></i>
    <div class="toast-content">
      <h5>${title}</h5>
      <p>${message}</p>
    </div>
    <button class="toast-close"><i class="fa-solid fa-xmark"></i></button>
  `;

  container.appendChild(toast);

  toast.querySelector('.toast-close').addEventListener('click', () => {
    toast.remove();
  });

  setTimeout(() => {
    if (toast.parentNode) {
      toast.style.animation = 'toastSlideIn 0.3s reverse forwards';
      setTimeout(() => toast.remove(), 300);
    }
  }, 5000);
}

// ==========================================================================
// 1. PASSENGER SIGN-IN & REGISTER AUTHENTICATION
// ==========================================================================
function setupAuthentication() {
  const authOverlay = document.getElementById('auth-overlay');
  const loginForm = document.getElementById('auth-login-form');
  const registerForm = document.getElementById('auth-register-form');
  
  const tabLoginBtn = document.getElementById('tab-login-btn');
  const tabRegBtn = document.getElementById('tab-register-btn');

  // Toggle Tab: Login
  tabLoginBtn.addEventListener('click', () => {
    tabLoginBtn.classList.add('active');
    tabRegBtn.classList.remove('active');
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
  });

  // Toggle Tab: Register
  tabRegBtn.addEventListener('click', () => {
    tabRegBtn.classList.add('active');
    tabLoginBtn.classList.remove('active');
    registerForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
  });

  // Submit Login
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login authentication failed.");
      }

      // Save user session
      state.currentUser = data.user;
      localStorage.setItem('railpass_user', JSON.stringify(data.user));

      // UI updates
      showToast("Access Granted", `Welcome back, ${data.user.name}!`, "success");
      completeLoginUI(data.user);
      authOverlay.classList.add('hidden');
      loginForm.reset();

    } catch (err) {
      showToast("Authentication Failed", err.message, "error");
    }
  });

  // Submit Registration
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const password = document.getElementById('reg-password').value;

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Profile creation failed.");
      }

      showToast("Account Created", "Your passenger profile was registered successfully! You can now log in.", "success");
      registerForm.reset();
      
      // Auto toggle back to login tab
      tabLoginBtn.click();
      document.getElementById('login-email').value = email;

    } catch (err) {
      showToast("Registration Failed", err.message, "error");
    }
  });

  // Logout Trigger
  document.getElementById('user-logout-btn').addEventListener('click', () => {
    state.currentUser = null;
    localStorage.removeItem('railpass_user');
    showToast("Logged Out", "You have been securely signed out.", "info");
    
    // Reset layout
    document.getElementById('search-results-container').classList.add('hidden');
    document.getElementById('seat-selector-container').classList.add('hidden');
    document.getElementById('ticket-success-container').classList.add('hidden');
    
    // Show auth overlay
    authOverlay.classList.remove('hidden');
    document.getElementById('user-session-block').classList.add('hidden');
  });

  // Check existing session on load
  const cachedUser = localStorage.getItem('railpass_user');
  if (cachedUser) {
    try {
      state.currentUser = JSON.parse(cachedUser);
      completeLoginUI(state.currentUser);
      authOverlay.classList.add('hidden');
    } catch (err) {
      localStorage.removeItem('railpass_user');
    }
  }
}

function completeLoginUI(user) {
  // Update header session badge
  document.getElementById('user-session-block').classList.remove('hidden');
  document.getElementById('user-name-lbl').innerText = user.name;
  document.getElementById('user-avatar-lbl').innerText = user.name.charAt(0).toUpperCase();

  // Populate booking history email lookup (mark read-only)
  const lookupEmail = document.getElementById('lookup-email');
  lookupEmail.value = user.email;

  // Auto populate passenger profile info inside ticket checkout form
  document.getElementById('chk-user-name').innerText = user.name;
  document.getElementById('chk-user-email').innerText = user.email;
  document.getElementById('chk-user-phone').innerText = user.phone;
}

// ==========================================================================
// SPA NAVIGATION SYSTEM
// ==========================================================================
function setupNavigation() {
  const navigateTo = (sectionKey) => {
    state.activeSection = sectionKey;
    
    Object.keys(sections).forEach(key => {
      if (key === sectionKey) {
        sections[key].classList.add('active');
      } else {
        sections[key].classList.remove('active');
      }
    });

    Object.keys(navButtons).forEach(key => {
      if (key === sectionKey) {
        navButtons[key].classList.add('active');
      } else {
        navButtons[key].classList.remove('active');
      }
    });

    if (sectionKey === 'admin') {
      fetchAdminAnalytics();
    }
    if (sectionKey === 'bookings' && state.currentUser) {
      fetchPassengerBookings(state.currentUser.email);
    }
  };

  navButtons.booking.addEventListener('click', (e) => { e.preventDefault(); navigateTo('booking'); });
  navButtons.bookings.addEventListener('click', (e) => { e.preventDefault(); navigateTo('bookings'); });
  navButtons.admin.addEventListener('click', (e) => { e.preventDefault(); navigateTo('admin'); });
  
  document.getElementById('nav-logo-btn').addEventListener('click', (e) => {
    e.preventDefault();
    navigateTo('booking');
    
    // Clear search and reservation subviews to restore clean home state
    document.getElementById('search-results-container').classList.add('hidden');
    document.getElementById('seat-selector-container').classList.add('hidden');
    document.getElementById('ticket-success-container').classList.add('hidden');
    document.getElementById('train-search-form').reset();
    
    // Reset active selection states
    state.selectedTrain = null;
    state.selectedClass = '';
    state.selectedSeat = null;
    
    showToast("Portal Home", "Search filters cleared successfully.", "info");
  });

  document.getElementById('view-dashboard-btn').addEventListener('click', () => {
    navigateTo('bookings');
  });
}

// ==========================================================================
// SEARCH FORM CONTROLLER
// ==========================================================================
function setupSearchForm() {
  const form = document.getElementById('train-search-form');
  const swapBtn = document.getElementById('swap-cities-btn');

  document.querySelectorAll('.popular-tags').forEach(wrapper => {
    const input = wrapper.previousElementSibling;
    wrapper.querySelectorAll('span').forEach(tag => {
      tag.addEventListener('click', () => {
        if (tag.id === 'tag-today') {
          const today = new Date().toISOString().split('T')[0];
          input.value = today;
        } else if (tag.id === 'tag-tomorrow') {
          const tomorrow = new Date();
          tomorrow.setDate(tomorrow.getDate() + 1);
          input.value = tomorrow.toISOString().split('T')[0];
        } else {
          input.value = tag.innerText;
        }
      });
    });
  });

  swapBtn.addEventListener('click', () => {
    const srcInput = document.getElementById('search-source');
    const destInput = document.getElementById('search-destination');
    const temp = srcInput.value;
    srcInput.value = destInput.value;
    destInput.value = temp;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const source = document.getElementById('search-source').value.trim();
    const destination = document.getElementById('search-destination').value.trim();
    const date = document.getElementById('search-date').value;

    state.searchParams = { source, destination, date };
    
    document.getElementById('seat-selector-container').classList.add('hidden');
    document.getElementById('ticket-success-container').classList.add('hidden');
    
    try {
      const response = await fetch(`/api/trains?source=${encodeURIComponent(source)}&destination=${encodeURIComponent(destination)}&date=${date}`);
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed to search trains");
      }
      
      const trains = await response.json();
      renderTrainResults(trains);
    } catch (err) {
      showToast("Search Failed", err.message, "error");
    }
  });
}

function renderTrainResults(trains) {
  const container = document.getElementById('search-results-container');
  const trainsList = document.getElementById('trains-list');
  const resultsCount = document.getElementById('results-count');
  const resultsDateDisplay = document.getElementById('results-date-display');

  resultsCount.innerText = trains.length;
  resultsDateDisplay.innerText = new Date(state.searchParams.date).toLocaleDateString('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });
  
  trainsList.innerHTML = '';
  
  if (trains.length === 0) {
    trainsList.innerHTML = `
      <div class="glass-card empty-state">
        <i class="fa-solid fa-train-slash icon"></i>
        <h3>No Trains Found</h3>
        <p>There are no scheduled direct routes between <strong>${state.searchParams.source}</strong> and <strong>${state.searchParams.destination}</strong>. Try expanding your search options.</p>
      </div>
    `;
    container.classList.remove('hidden');
    return;
  }

  trains.forEach(train => {
    const card = document.createElement('div');
    const hasSeats = Object.values(train.availability).some(c => c.available > 0);
    card.className = `glass-card train-card ${hasSeats ? 'has-availability' : ''}`;
    
    const dep = train.departure_time.split(':');
    const arr = train.arrival_time.split(':');
    let diffMins = (parseInt(arr[0]) * 60 + parseInt(arr[1])) - (parseInt(dep[0]) * 60 + parseInt(dep[1]));
    if (diffMins < 0) diffMins += 24 * 60;
    const durHours = Math.floor(diffMins / 60);
    const durMins = diffMins % 60;
    const durationStr = `${durHours}h ${durMins}m`;

    card.innerHTML = `
      <div class="train-card-main">
        <div class="train-info-block">
          <div class="train-name-no">
            <h3>${train.name}</h3>
            <span class="train-number-badge">${train.number}</span>
          </div>
          <div class="route-meta">
            <span><i class="fa-solid fa-arrow-right-long"></i> Express Daily scheduled service</span>
          </div>
        </div>

        <div class="train-schedule-block">
          <div class="schedule-node">
            <span class="time">${train.departure_time}</span>
            <span class="station">${train.source}</span>
          </div>
          
          <div class="duration-line">
            <div class="line"></div>
            <i class="fa-solid fa-arrow-right"></i>
            <span class="duration">${durationStr}</span>
          </div>

          <div class="schedule-node">
            <span class="time">${train.arrival_time}</span>
            <span class="station">${train.destination}</span>
          </div>
        </div>
      </div>

      <div class="train-classes-container">
        ${renderClassBox(train, 'General', 'General', train.general_fare)}
        ${renderClassBox(train, 'Sleeper', 'Sleeper', train.sleeper_fare)}
        ${renderClassBox(train, 'AC 3', 'AC 3 Tier', train.ac3_fare)}
        ${renderClassBox(train, 'AC 2', 'AC 2 Tier', train.ac2_fare)}
      </div>
    `;

    card.querySelectorAll('.class-tier-box:not(.disabled)').forEach(box => {
      box.addEventListener('click', () => {
        document.querySelectorAll('.class-tier-box').forEach(b => b.classList.remove('selected-class'));
        box.classList.add('selected-class');
        loadSeatLayout(train, box.dataset.class);
      });
    });

    trainsList.appendChild(card);
  });

  container.classList.remove('hidden');
}

function renderClassBox(train, classKey, classLabel, fare) {
  const data = train.availability[classKey];
  if (!data || data.total === 0) {
    return `
      <div class="class-tier-box disabled">
        <div class="class-header">
          <span>${classLabel}</span>
        </div>
        <div class="class-fare">₹${fare.toFixed(0)}</div>
        <div class="class-status full"><i class="fa-solid fa-circle-xmark"></i> Not Available</div>
      </div>
    `;
  }

  const isAvailable = data.available > 0;
  return `
    <div class="class-tier-box" data-class="${classKey}">
      <div class="class-header">
        <span>${classLabel}</span>
      </div>
      <div class="class-fare">₹${fare.toFixed(0)}</div>
      <div class="class-status ${isAvailable ? 'available' : 'full'}">
        <i class="fa-solid ${isAvailable ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i> 
        ${isAvailable ? `${data.available} Seats` : 'REGRET'}
      </div>
    </div>
  `;
}

// ==========================================================================
// 2. REDESIGNED SPACIOUS SIMPLIFIED COMPARTMENT SEAT GRID
// ==========================================================================
function setupSeatSelector() {
  const backBtn = document.getElementById('seat-back-btn');
  backBtn.addEventListener('click', () => {
    document.getElementById('seat-selector-container').classList.add('hidden');
    document.getElementById('search-results-container').scrollIntoView({ behavior: 'smooth' });
  });
}

async function loadSeatLayout(train, travelClass) {
  state.selectedTrain = train;
  state.selectedClass = travelClass;
  state.selectedSeat = null;

  const date = state.searchParams.date;
  const container = document.getElementById('seat-selector-container');
  const grid = document.getElementById('coach-seat-grid');
  
  document.getElementById('sel-train-name').innerText = `${train.name} (${train.number})`;
  document.getElementById('sel-class-name').innerText = travelClass;
  document.getElementById('sel-date-name').innerText = new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });

  document.getElementById('booking-checkout-panel').classList.add('hidden');

  try {
    const response = await fetch(`/api/trains/${train.id}/seats?class=${encodeURIComponent(travelClass)}&date=${date}`);
    if (!response.ok) {
      throw new Error("Failed to load compartment map");
    }

    const data = await response.json();
    
    grid.innerHTML = '';
    
    data.seats.forEach(seat => {
      const seatBox = document.createElement('div');
      const stateClass = seat.is_booked === 1 ? 'booked' : 'available';
      seatBox.className = `seat-box ${stateClass}`;
      seatBox.dataset.seatNumber = seat.seat_number;
      seatBox.dataset.berth = seat.berth_type;
      
      seatBox.innerHTML = `
        <span class="num">${seat.seat_number.split('-')[1]}</span>
        <span class="berth">${seat.berth_type}</span>
      `;

      if (seat.is_booked === 0) {
        seatBox.addEventListener('click', () => {
          grid.querySelectorAll('.seat-box.selected').forEach(b => {
            b.classList.remove('selected');
            b.classList.add('available');
          });

          seatBox.classList.remove('available');
          seatBox.classList.add('selected');
          
          state.selectedSeat = seat.seat_number;
          openCheckoutPanel(seat.seat_number, seat.berth_type);
        });
      }

      grid.appendChild(seatBox);
    });

    container.classList.remove('hidden');
    container.scrollIntoView({ behavior: 'smooth' });

  } catch (err) {
    showToast("Error Loading Compartment Map", err.message, "error");
  }
}

function openCheckoutPanel(seatNumber, berthType) {
  const panel = document.getElementById('booking-checkout-panel');
  
  document.getElementById('booking-train-id').value = state.selectedTrain.id;
  document.getElementById('booking-class').value = state.selectedClass;
  document.getElementById('booking-seat-number').value = seatNumber;
  document.getElementById('booking-journey-date').value = state.searchParams.date;

  document.getElementById('checkout-seat-badge').innerText = seatNumber;
  document.getElementById('checkout-berth-badge').innerText = `${berthType} Berth`;

  let fare = 0;
  if (state.selectedClass === 'General') fare = state.selectedTrain.general_fare;
  if (state.selectedClass === 'Sleeper') fare = state.selectedTrain.sleeper_fare;
  if (state.selectedClass === 'AC 3') fare = state.selectedTrain.ac3_fare;
  if (state.selectedClass === 'AC 2') fare = state.selectedTrain.ac2_fare;

  document.getElementById('checkout-fare-val').innerText = `₹${fare.toFixed(2)}`;

  panel.classList.remove('hidden');
  panel.scrollIntoView({ behavior: 'smooth' });
}

// ==========================================================================
// 3. TRANSACTION CONFIRMED POP-UP MODAL CONTROLLER
// ==========================================================================
let lastConfirmedBookingData = null; // Buffer to hold booking information

function setupCheckoutForm() {
  const form = document.getElementById('ticket-booking-form');
  const confirmBtn = document.getElementById('confirm-booking-btn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!state.currentUser) {
      showToast("Access Denied", "Please login to proceed with reservations.", "error");
      return;
    }

    confirmBtn.disabled = true;
    confirmBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Securing ACID locks...`;

    const payload = {
      trainId: parseInt(document.getElementById('booking-train-id').value),
      class: document.getElementById('booking-class').value,
      seatNumber: document.getElementById('booking-seat-number').value,
      journeyDate: document.getElementById('booking-journey-date').value,
      passengerId: state.currentUser.id
    };

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Transactional double-booking catch aborted.");
      }

      // Store in global buffer for e-ticket popups
      lastConfirmedBookingData = data;

      // Pop-up modal with ticket details
      openSuccessPopupModal(data);

      // Pre-render printable ticket in the background
      renderDigitalTicket(data);
      
    } catch (err) {
      showToast("Reservation Failed", err.message, "error");
      loadSeatLayout(state.selectedTrain, state.selectedClass);
    } finally {
      confirmBtn.disabled = false;
      confirmBtn.innerHTML = `<i class="fa-solid fa-credit-card"></i> Proceed & Book Ticket`;
    }
  });

  document.getElementById('book-another-btn').addEventListener('click', () => {
    document.getElementById('ticket-success-container').classList.add('hidden');
    document.getElementById('train-search-form').scrollIntoView({ behavior: 'smooth' });
    form.reset();
  });
}

function openSuccessPopupModal(data) {
  document.getElementById('pop-pnr').innerText = data.pnr;
  document.getElementById('pop-passenger').innerText = data.passengerName;
  document.getElementById('pop-train').innerText = `${data.trainName} (${data.trainNumber})`;
  
  // Classify berth layout label
  const numPart = data.seatNumber.split('-')[1];
  let berth = "Standard";
  if (data.class === 'General') {
    const idx = parseInt(numPart) % 6;
    berth = (idx === 1 || idx === 0) ? "Window" : (idx === 2 || idx === 5) ? "Middle" : "Aisle";
  } else if (data.class === 'Sleeper' || data.class === 'AC 3') {
    const idx = parseInt(numPart) % 8;
    berth = (idx === 1 || idx === 4) ? "Lower" : (idx === 2 || idx === 5) ? "Middle" : (idx === 3 || idx === 6) ? "Upper" : (idx === 7) ? "Side Lower" : "Side Upper";
  } else {
    const idx = parseInt(numPart) % 6;
    berth = (idx === 1 || idx === 3) ? "Lower" : (idx === 2 || idx === 4) ? "Upper" : (idx === 5) ? "Side Lower" : "Side Upper";
  }

  document.getElementById('pop-seat').innerText = `${data.seatNumber} (${data.class} coach - ${berth} Berth)`;
  document.getElementById('pop-date').innerText = new Date(data.journeyDate).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric'
  });
  document.getElementById('pop-fare').innerText = `₹${data.fare.toFixed(2)}`;

  // Show Modal Popup
  document.getElementById('booking-success-modal').classList.remove('hidden');
}

function setupModalActions() {
  const successModal = document.getElementById('booking-success-modal');

  // Popup Action: View Ticket
  document.getElementById('pop-close-show-tkt-btn').addEventListener('click', () => {
    successModal.classList.add('hidden');
    document.getElementById('search-results-container').classList.add('hidden');
    document.getElementById('seat-selector-container').classList.add('hidden');
    document.getElementById('ticket-success-container').classList.remove('hidden');
    document.getElementById('printable-ticket').scrollIntoView({ behavior: 'smooth' });
  });

  // Popup Action: Go to Dashboard
  document.getElementById('pop-close-go-dashboard-btn').addEventListener('click', () => {
    successModal.classList.add('hidden');
    document.getElementById('search-results-container').classList.add('hidden');
    document.getElementById('seat-selector-container').classList.add('hidden');
    navButtons.bookings.click(); // Navigates & fetches
  });
}

function renderDigitalTicket(data) {
  document.getElementById('tkt-pnr').innerText = data.pnr;
  
  const getAbbr = (city) => city.substring(0, 3).toUpperCase();
  document.getElementById('tkt-source-code').innerText = getAbbr(data.source);
  document.getElementById('tkt-source-name').innerText = data.source;
  document.getElementById('tkt-dep-time').innerText = data.departureTime;
  
  document.getElementById('tkt-dest-code').innerText = getAbbr(data.destination);
  document.getElementById('tkt-dest-name').innerText = data.destination;
  document.getElementById('tkt-arr-time').innerText = data.arrivalTime;

  document.getElementById('tkt-train-name').innerText = data.trainName;
  document.getElementById('tkt-train-number').innerText = data.trainNumber;
  
  document.getElementById('tkt-date').innerText = new Date(data.journeyDate).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric'
  });

  document.getElementById('tkt-passenger-name').innerText = data.passengerName;
  document.getElementById('tkt-class').innerText = `${data.class} coach`;
  
  const numPart = data.seatNumber.split('-')[1];
  let berth = "Standard";
  if (data.class === 'General') {
    const idx = parseInt(numPart) % 6;
    berth = (idx === 1 || idx === 0) ? "Window" : (idx === 2 || idx === 5) ? "Middle" : "Aisle";
  } else if (data.class === 'Sleeper' || data.class === 'AC 3') {
    const idx = parseInt(numPart) % 8;
    berth = (idx === 1 || idx === 4) ? "Lower" : (idx === 2 || idx === 5) ? "Middle" : (idx === 3 || idx === 6) ? "Upper" : (idx === 7) ? "Side Lower" : "Side Upper";
  } else {
    const idx = parseInt(numPart) % 6;
    berth = (idx === 1 || idx === 3) ? "Lower" : (idx === 2 || idx === 4) ? "Upper" : (idx === 5) ? "Side Lower" : "Side Upper";
  }

  document.getElementById('tkt-seat').innerText = `${data.seatNumber} (${berth})`;
  document.getElementById('tkt-barcode-id').innerText = `TXN-${data.pnr}-${data.bookingId}`;
  document.getElementById('tkt-fare').innerText = `₹${data.fare.toFixed(2)}`;
}

// ==========================================================================
// PASSENGER BOOKING HISTORY PORTAL (CANCELLATIONS & REFUNDS)
// ==========================================================================
function setupPassengerLookup() {
  const form = document.getElementById('passenger-lookup-form');
  
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (state.currentUser) {
      fetchPassengerBookings(state.currentUser.email);
    }
  });

  document.getElementById('empty-go-book-btn').addEventListener('click', () => {
    navButtons.booking.click();
  });
}

async function fetchPassengerBookings(email) {
  const resultsContainer = document.getElementById('lookup-results-container');
  const emptyState = document.getElementById('lookup-empty-state');
  const bookingsList = document.getElementById('passenger-bookings-list');

  resultsContainer.classList.add('hidden');
  emptyState.classList.add('hidden');

  try {
    const response = await fetch(`/api/passengers/${encodeURIComponent(email)}/bookings`);
    const data = await response.json();

    if (!response.ok) {
      if (response.status === 404) {
        emptyState.classList.remove('hidden');
        return;
      }
      throw new Error(data.error || "Failed to retrieve reservation logs");
    }

    document.getElementById('profile-name').innerText = data.passenger.name;
    document.getElementById('profile-email').innerText = data.passenger.email;
    document.getElementById('profile-phone').innerText = data.passenger.phone;
    document.getElementById('profile-ticket-count').innerText = data.bookings.length;

    bookingsList.innerHTML = '';

    if (data.bookings.length === 0) {
      emptyState.classList.remove('hidden');
    } else {
      data.bookings.forEach(booking => {
        const item = document.createElement('div');
        const stateClass = booking.booking_status.toLowerCase();
        item.className = `timeline-item ${stateClass}`;

        const isConfirmed = booking.booking_status === 'Confirmed';
        
        let footerContent = '';
        if (isConfirmed) {
          footerContent = `
            <button class="danger-btn cancel-ticket-btn" data-booking-id="${booking.booking_id}">
              <i class="fa-solid fa-rectangle-xmark"></i> Cancel Ticket
            </button>
          `;
        } else {
          footerContent = `
            <div class="refund-info-badge">
              <i class="fa-solid fa-circle-dollar-to-slot"></i>
              Refund Processed: <strong>₹${booking.refund_amount.toFixed(2)}</strong> via REF-${booking.refund_reference}
            </div>
          `;
        }

        item.innerHTML = `
          <div class="glass-card timeline-card">
            <div class="timeline-card-header">
              <div class="train-info">
                <h4>${booking.train_name} (${booking.train_number})</h4>
                <p>PNR ID: <strong>${booking.pnr}</strong></p>
              </div>
              <span class="status-badge ${stateClass}">
                <i class="fa-solid ${isConfirmed ? 'fa-circle-check' : 'fa-ban'}"></i>
                ${booking.booking_status}
              </span>
            </div>

            <div class="timeline-card-body">
              <div class="detail-item">
                <span class="label">ROUTE</span>
                <span class="value">${booking.source} &rarr; ${booking.destination}</span>
              </div>
              <div class="detail-item">
                <span class="label">TRAVEL DATE</span>
                <span class="value">${new Date(booking.journey_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </div>
              <div class="detail-item">
                <span class="label">SEAT / CLASS</span>
                <span class="valueHighlight">${booking.seat_number} (${booking.class})</span>
              </div>
              <div class="detail-item">
                <span class="label">FARE PAID</span>
                <span class="value">₹${booking.fare.toFixed(2)}</span>
              </div>
            </div>

            <div class="timeline-card-footer">
              <div style="font-size: 11px; color: var(--text-muted);">
                Reserved on: ${booking.booking_date}
              </div>
              ${footerContent}
            </div>
          </div>
        `;

        if (isConfirmed) {
          item.querySelector('.cancel-ticket-btn').addEventListener('click', () => {
            cancelTicket(booking.booking_id, booking.pnr);
          });
        }

        bookingsList.appendChild(item);
      });
      resultsContainer.classList.remove('hidden');
    }

  } catch (err) {
    showToast("Lookup Error", err.message, "error");
  }
}

async function cancelTicket(bookingId, pnr) {
  if (!confirm(`Are you absolutely sure you want to cancel PNR ${pnr}?\n\nCancellation Policy:\n- 90% Refund processed back instantly.\n- 10% Clerk retention fee applied.`)) {
    return;
  }

  try {
    const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
      method: 'POST'
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to cancel ticket");
    }

    showToast("Ticket Cancelled", `PNR ${pnr} cancelled successfully. Refund of ₹${data.refundAmount.toFixed(2)} processed.`, "success");
    fetchPassengerBookings(state.currentUser.email);

  } catch (err) {
    showToast("Cancellation Error", err.message, "error");
  }
}

// ==========================================================================
// ADMINISTRATIVE LEDGER & REVENUE METRICS
// ==========================================================================
function setupAdminDashboard() {
  const resetBtn = document.getElementById('admin-reset-db-btn');
  
  resetBtn.addEventListener('click', async () => {
    if (!confirm("WARNING: This will purge all reservation histories, passenger details, refund logs, and release all seat inventories back to zero. This action is irreversible.\n\nDo you want to proceed?")) {
      return;
    }

    try {
      const response = await fetch('/api/reset', { method: 'POST' });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      showToast("System Reset Successful", data.message, "success");
      fetchAdminAnalytics();
    } catch (err) {
      showToast("Reset Failed", err.message, "error");
    }
  });
}

async function fetchAdminAnalytics() {
  try {
    const response = await fetch('/api/admin/analytics');
    if (!response.ok) {
      throw new Error("Failed to load analytics dossier");
    }

    const data = await response.json();

    document.getElementById('admin-total-revenue').innerText = `₹${data.totalRevenue.toFixed(2)}`;
    document.getElementById('admin-active-bookings').innerText = data.activeBookings;
    document.getElementById('admin-cancelled-bookings').innerText = data.cancelledBookings;
    document.getElementById('admin-total-passengers').innerText = data.totalPassengers;

    const tableBody = document.querySelector('#admin-train-table tbody');
    tableBody.innerHTML = '';
    
    data.trainRevenue.forEach(train => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td class="train-cell">
          <strong>${train.name}</strong>
          <span>No: ${train.number}</span>
        </td>
        <td>${train.source} &rarr; ${train.destination}</td>
        <td><span class="badge" style="background: rgba(16, 185, 129, 0.15); border: 1px solid var(--seat-available); color: var(--seat-available); box-shadow: none;">${train.active_bookings_count}</span></td>
        <td><span class="badge" style="background: rgba(239, 68, 68, 0.15); border: 1px solid var(--seat-booked); color: var(--seat-booked); box-shadow: none;">${train.cancelled_bookings_count}</span></td>
        <td class="price-cell">₹${(train.revenue || 0).toFixed(2)}</td>
      `;
      tableBody.appendChild(row);
    });

    const graphContainer = document.getElementById('admin-occupancy-graph');
    graphContainer.innerHTML = '';

    if (data.classOccupancy.length === 0) {
      graphContainer.innerHTML = '<p class="text-center font-sm text-muted">No seat layouts currently initialized. Seat maps populate as users search or make bookings.</p>';
    } else {
      data.classOccupancy.forEach(cls => {
        const row = document.createElement('div');
        row.className = 'progress-row';
        row.innerHTML = `
          <div class="row-meta">
            <span class="label">${cls.class} Tier</span>
            <span class="percentage">${cls.occupancy_percentage}% (${cls.booked_seats}/${cls.total_seats})</span>
          </div>
          <div class="progress-bar-bg">
            <div class="progress-bar-fill" style="width: ${cls.occupancy_percentage}%"></div>
          </div>
        `;
        graphContainer.appendChild(row);
      });
    }

    const logBody = document.querySelector('#admin-logs-table tbody');
    logBody.innerHTML = '';

    if (data.recentBookings.length === 0) {
      logBody.innerHTML = `<tr><td colspan="7" class="text-center" style="color: var(--text-muted);">No system transactions logged yet.</td></tr>`;
    } else {
      data.recentBookings.forEach(booking => {
        const row = document.createElement('tr');
        const isConfirmed = booking.status === 'Confirmed';
        const badgeClass = isConfirmed ? 'confirmed' : 'cancelled';

        row.innerHTML = `
          <td class="pnr-cell">${booking.pnr}</td>
          <td>
            <div class="train-cell">
              <strong>${booking.passenger_name}</strong>
              <span>${booking.passenger_email}</span>
            </div>
          </td>
          <td>
            <div class="train-cell">
              <strong>${booking.train_name}</strong>
              <span>No: ${booking.train_number}</span>
            </div>
          </td>
          <td><span class="valueHighlight">${booking.seat_number}</span> (${booking.class})</td>
          <td class="price-cell">₹${booking.fare.toFixed(2)}</td>
          <td style="font-size: 11px; font-family: monospace;">${booking.booking_date}</td>
          <td>
            <span class="status-badge ${badgeClass}" style="padding: 2px 6px; font-size: 10px;">
              <i class="fa-solid ${isConfirmed ? 'fa-circle-check' : 'fa-ban'}"></i>
              ${booking.status}
            </span>
          </td>
        `;
        logBody.appendChild(row);
      });
    }

  } catch (err) {
    showToast("Analytics Ledger Error", err.message, "error");
  }
}
