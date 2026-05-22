# RailPass: Mini Railway Reservation System

The **Mini Railway Reservation System** is a backend-driven railway ticketing and seat inventory management platform. It has been fully rebuilt from the ground up to use **PostgreSQL** as the primary relational database system, backed by a **Node.js + Express** server. It delivers transaction-safe, highly concurrent seat management while maintaining a premium visual client dashboard.

---

## 🚀 Key Architectural & Stack Upgrades

### 1. PostgreSQL Database Backend
*   **Highly Concurrent System**: Replaced legacy SQLite3 file-level locking with a dedicated local **PostgreSQL** database instance.
*   **Row-Level Transaction Locks**: In standard databases, concurrent bookings can cause "double-bookings". We solved this by using PostgreSQL's native **`SELECT ... FOR UPDATE`** syntax inside an atomic ACID transaction. This locks *only* the specific seat row being purchased, allowing other passengers to book seats in parallel without bottlenecking!
*   **Persistent User-Space DB Cluster**: Setup inside the workspace under the `pgdata/` directory, allowing local execution without needing system-wide administrative (`sudo`) root permissions.

### 2. Full-Stack Tech Configuration
*   **Frontend**: Plain HTML5 semantic layouts, Vanilla CSS3 (curated HSL amethyst gradients, glassmorphism, responsive visual cards), and Vanilla ES6 JavaScript (handling state, responsive grid rendering, modal overlays).
*   **Backend**: Node.js runtime and Express.js web framework.
*   **Database**: PostgreSQL client pool (`pg` npm package).

### 3. Comprehensive Passenger Flows
*   **Credentials-Based Passenger Auth**: When landing on the page, an immersive modal backdrop prompts for **Log In** or **Register Account**, securely writing traveler details to PostgreSQL.
*   **Autofilled Checkout**: Logged-in profile data auto-fills passenger info inside the spacious seat checkout panel, speeding up booking times.
*   **Confirmed Booking Pop-up**: Succeeding transactions trigger a classy pop-up overlay showing a large green checkmark, monospace yellow glowing PNR reference, seat/coach info, and fare details.
*   **Dot-Matrix Boarding Pass**: Offers a high-fidelity printable digital e-ticket with simulated thermal barcodes.
*   **Home Logo Redirection**: Clicking the "RailPass" logo dynamically navigates back to the main search view, resetting the input forms, train lists, and seat selectors to a clean dashboard state without ending the traveler's active session.

---

## 📂 Project Directory Structure

```
/home/parth/RailwayProject/
├── package.json         # project metadata and Express + pg dependencies
├── server.js            # Express API backend, PostgreSQL pool clients, and seed data
├── pgdata/              # Local PostgreSQL database cluster cluster directory
├── public/              # High-fidelity Single Page Client-side Application assets
│   ├── index.html       # Gorgeous semantic structures, login dialogs, and popups
│   ├── css/
│   │   └── style.css    # Responsive HSL design tokens, HSL gradients, simple seat grids
│   └── js/
│       └── app.js       # Auth cache states, simplified grid generation, booking overlays
└── README.md            # Startup handbook (this file)
```

---

## 🛠️ Getting Started

### 1. Rebuild & Initialize Database
The PostgreSQL database cluster is pre-initialized under `pgdata/` inside this workspace. 

To start the database server locally:
```bash
/usr/lib/postgresql/18/bin/pg_ctl -D /home/parth/RailwayProject/pgdata -o "-p 5432 -k /home/parth/RailwayProject/pgdata" start
```
*(If you need to create the database schema anew, run `createdb -h localhost -p 5432 railpass`.)*

### 2. Install Project Dependencies
Uninstall any legacy dependencies and configure the PostgreSQL driver:
```bash
npm install
```

### 3. Start the Node Server
Run the Express startup controller:
```bash
npm run start
```
Upon connection, the server connects to PostgreSQL at `localhost:5432/railpass`, automatically seeds 10 default schedules (such as *Jaipur Double Decker*, *Goa Express*, *Sabarmati Express*) if the table is empty, and starts listening:

👉 **[http://localhost:3000](http://localhost:3000)**
