# Mini Railway Reservation System

The **Mini Railway Reservation System** is a backend-driven railway ticketing and seat inventory management platform. Built using **Node.js, Express, and SQLite3**, it provides a solid foundation for transaction safety while offering a premium, high-fidelity user interface.

---

## 🚀 Key Architectural Strengths

### 1. Credentials-Based User Authentication
* When landing on the portal, a beautiful full-screen backdrop overlay blocks interactions until travelers **Log In** or **Register a New Account**.
* Passenger credentials (name, email, phone, password) are securely stored in the database.
* **Autofilled Checkout**: Once logged in, seat reservations automatically pull your profile from your current session—no need to type details during checkout!

### 2. Expanded Route Network (New Stations)
* Total station support has been expanded to include: **Delhi, Mumbai, Pune, Chennai, Kolkata, Jaipur, Goa, Ahmedabad, Secunderabad, and Guwahati**.
* Over 10 premium daily schedules (such as the *Jaipur Double Decker*, *Goa Express*, *Sabarmati Express*) are seeded out-of-the-box.

### 3. Redesigned Simplified Seat Selection Grid
* Replaced the complex simulated chassis diagram with a **spacious, highly readable grid of rounded seat boxes**.
* Each seat displays its clean seat number and berth classification (e.g. *Lower, Middle, Upper, Side Lower, Side Upper, Window, Aisle*) clearly.
* Selecting a seat triggers an elegant glowing amethyst halo.

### 4. Confirmed Ticket Pop-up Overlay Dialog
* Upon clicking "Proceed & Book", a gorgeous custom modal dialogue slides into view with a heavy backdrop blur.
* Displays a green glowing checkmark, a monospace PNR reference, passenger details, seat stats, and prices immediately before rendering the physical ticket.

### 5. ACID Transactions & Double-Booking Proofing
* To prevent race conditions, the system uses SQLite's **`BEGIN IMMEDIATE TRANSACTION`** writing mode. This ensures seat checks and updates are atomic and 100% double-booking-free.

---

## 📂 Project Directory Structure

```
/home/parth/RailwayProject/
├── package.json         # npm dependencies and dev run scripts
├── server.js            # Express API endpoints, SQLite queries, and seed data
├── database.db          # Auto-created SQLite database file
├── public/              # High-fidelity Single Page Application assets
│   ├── index.html       # Gorgeous semantic structures, login dialogs, and popups
│   ├── css/
│   │   └── style.css    # Responsive HSL, classy purple/green gradients, simple seat grids
│   └── js/
│       └── app.js       # Authentication state, simplified grid generation, booking overlays
└── README.md            # Startup handbook (this file)
```

---

## 🛠️ Getting Started

### 1. Install Dependencies
Run the package installation:
```bash
npm install
```

### 2. Start the Server
Launch the local Express server:
```bash
npm run start
```

The server will automatically generate the SQLite tables, seed them with premium trains, and listen on:
👉 **[http://localhost:3000](http://localhost:3000)**
