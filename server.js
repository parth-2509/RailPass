const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Enable JSON parser and static files
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Database connection
const dbPath = path.join(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database at', dbPath);
    initializeDatabase();
  }
});

// Wrap SQLite methods in Promises
const dbRun = (sql, params = []) => new Promise((resolve, reject) => {
  db.run(sql, params, function(err) {
    if (err) reject(err);
    else resolve({ id: this.lastID, changes: this.changes });
  });
});

const dbGet = (sql, params = []) => new Promise((resolve, reject) => {
  db.get(sql, params, (err, row) => {
    if (err) reject(err);
    else resolve(row);
  });
});

const dbAll = (sql, params = []) => new Promise((resolve, reject) => {
  db.all(sql, params, (err, rows) => {
    if (err) reject(err);
    else resolve(rows);
  });
});

// Database schema initialization
async function initializeDatabase() {
  try {
    // 1. Create Trains Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS trains (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        number TEXT UNIQUE NOT NULL,
        source TEXT NOT NULL,
        destination TEXT NOT NULL,
        departure_time TEXT NOT NULL,
        arrival_time TEXT NOT NULL,
        general_capacity INTEGER NOT NULL,
        sleeper_capacity INTEGER NOT NULL,
        ac3_capacity INTEGER NOT NULL,
        ac2_capacity INTEGER NOT NULL,
        general_fare REAL NOT NULL,
        sleeper_fare REAL NOT NULL,
        ac3_fare REAL NOT NULL,
        ac2_fare REAL NOT NULL
      )
    `);

    // 2. Create Passengers Table (Includes PASSWORD for authenticating users)
    await dbRun(`
      CREATE TABLE IF NOT EXISTS passengers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        phone TEXT NOT NULL,
        password TEXT NOT NULL
      )
    `);

    // 3. Create Seats Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS seats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        train_id INTEGER NOT NULL,
        seat_number TEXT NOT NULL,
        class TEXT NOT NULL,
        journey_date TEXT NOT NULL,
        is_booked INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (train_id) REFERENCES trains (id),
        UNIQUE(train_id, seat_number, journey_date, class)
      )
    `);

    // 4. Create Bookings Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        booking_reference TEXT UNIQUE NOT NULL,
        passenger_id INTEGER NOT NULL,
        train_id INTEGER NOT NULL,
        class TEXT NOT NULL,
        seat_number TEXT NOT NULL,
        journey_date TEXT NOT NULL,
        fare REAL NOT NULL,
        status TEXT NOT NULL DEFAULT 'Confirmed', -- Confirmed, Cancelled
        booking_date TEXT NOT NULL,
        FOREIGN KEY (passenger_id) REFERENCES passengers (id),
        FOREIGN KEY (train_id) REFERENCES trains (id)
      )
    `);

    // 5. Create Refunds Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS refunds (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        booking_id INTEGER NOT NULL,
        refund_reference TEXT UNIQUE NOT NULL,
        amount REAL NOT NULL,
        processed_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Processed',
        FOREIGN KEY (booking_id) REFERENCES bookings (id)
      )
    `);

    // Seed default trains if empty
    const trainCount = await dbGet("SELECT COUNT(*) as count FROM trains");
    if (trainCount.count === 0) {
      console.log("Seeding expanded train route list (including new stations)...");
      const defaultTrains = [
        {
          name: "Mumbai Rajdhani Express",
          number: "12951",
          source: "Mumbai",
          destination: "Delhi",
          departure_time: "17:00",
          arrival_time: "08:30",
          general_capacity: 0,
          sleeper_capacity: 60,
          ac3_capacity: 40,
          ac2_capacity: 30,
          general_fare: 0,
          sleeper_fare: 820.00,
          ac3_fare: 1850.00,
          ac2_fare: 2650.00
        },
        {
          name: "Gatimaan Express",
          number: "12050",
          source: "Delhi",
          destination: "Agra",
          departure_time: "08:10",
          arrival_time: "09:50",
          general_capacity: 30,
          sleeper_capacity: 40,
          ac3_capacity: 30,
          ac2_capacity: 20,
          general_fare: 150.00,
          sleeper_fare: 350.00,
          ac3_fare: 750.00,
          ac2_fare: 1050.00
        },
        {
          name: "Howrah Duronto Express",
          number: "12274",
          source: "Delhi",
          destination: "Kolkata",
          departure_time: "12:40",
          arrival_time: "06:10",
          general_capacity: 0,
          sleeper_capacity: 80,
          ac3_capacity: 50,
          ac2_capacity: 30,
          general_fare: 0,
          sleeper_fare: 910.00,
          ac3_fare: 2150.00,
          ac2_fare: 3050.00
        },
        {
          name: "Deccan Queen Express",
          number: "12124",
          source: "Pune",
          destination: "Mumbai",
          departure_time: "07:15",
          arrival_time: "10:25",
          general_capacity: 60,
          sleeper_capacity: 50,
          ac3_capacity: 30,
          ac2_capacity: 15,
          general_fare: 110.00,
          sleeper_fare: 220.00,
          ac3_fare: 490.00,
          ac2_fare: 720.00
        },
        {
          name: "Chennai Mail",
          number: "12658",
          source: "Chennai",
          destination: "Bangalore",
          departure_time: "22:15",
          arrival_time: "04:40",
          general_capacity: 40,
          sleeper_capacity: 60,
          ac3_capacity: 40,
          ac2_capacity: 20,
          general_fare: 130.00,
          sleeper_fare: 270.00,
          ac3_fare: 620.00,
          ac2_fare: 900.00
        },
        {
          name: "Jaipur Double Decker",
          number: "12986",
          source: "Delhi",
          destination: "Jaipur",
          departure_time: "17:35",
          arrival_time: "22:05",
          general_capacity: 80,
          sleeper_capacity: 60,
          ac3_capacity: 40,
          ac2_capacity: 20,
          general_fare: 120.00,
          sleeper_fare: 250.00,
          ac3_fare: 580.00,
          ac2_fare: 850.00
        },
        {
          name: "Goa Express",
          number: "12780",
          source: "Mumbai",
          destination: "Goa",
          departure_time: "15:45",
          arrival_time: "06:15",
          general_capacity: 40,
          sleeper_capacity: 80,
          ac3_capacity: 40,
          ac2_capacity: 20,
          general_fare: 300.00,
          sleeper_fare: 650.00,
          ac3_fare: 1500.00,
          ac2_fare: 2200.00
        },
        {
          name: "Sabarmati Express",
          number: "19168",
          source: "Mumbai",
          destination: "Ahmedabad",
          departure_time: "22:30",
          arrival_time: "06:50",
          general_capacity: 80,
          sleeper_capacity: 80,
          ac3_capacity: 40,
          ac2_capacity: 20,
          general_fare: 180.00,
          sleeper_fare: 400.00,
          ac3_fare: 820.00,
          ac2_fare: 1200.00
        },
        {
          name: "Charminar Express",
          number: "12760",
          source: "Chennai",
          destination: "Hyderabad",
          departure_time: "17:30",
          arrival_time: "08:00",
          general_capacity: 50,
          sleeper_capacity: 80,
          ac3_capacity: 40,
          ac2_capacity: 20,
          general_fare: 220.00,
          sleeper_fare: 480.00,
          ac3_fare: 980.00,
          ac2_fare: 1400.00
        },
        {
          name: "Kaziranga Express",
          number: "13181",
          source: "Kolkata",
          destination: "Guwahati",
          departure_time: "09:05",
          arrival_time: "03:45",
          general_capacity: 40,
          sleeper_capacity: 60,
          ac3_capacity: 30,
          ac2_capacity: 15,
          general_fare: 350.00,
          sleeper_fare: 750.00,
          ac3_fare: 1720.00,
          ac2_fare: 2450.00
        }
      ];

      for (const t of defaultTrains) {
        await dbRun(`
          INSERT INTO trains (
            name, number, source, destination, departure_time, arrival_time,
            general_capacity, sleeper_capacity, ac3_capacity, ac2_capacity,
            general_fare, sleeper_fare, ac3_fare, ac2_fare
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          t.name, t.number, t.source, t.destination, t.departure_time, t.arrival_time,
          t.general_capacity, t.sleeper_capacity, t.ac3_capacity, t.ac2_capacity,
          t.general_fare, t.sleeper_fare, t.ac3_fare, t.ac2_fare
        ]);
      }
      console.log("Seeding expanded train route list complete.");
    }
  } catch (err) {
    console.error('Error during database initialization:', err.message);
  }
}

// Seat Label & Berth Type Helpers
const getSleeperBerthType = (index) => {
  const mod = index % 8;
  if (mod === 1 || mod === 4) return "Lower";
  if (mod === 2 || mod === 5) return "Middle";
  if (mod === 3 || mod === 6) return "Upper";
  if (mod === 7) return "Side Lower";
  return "Side Upper";
};

const getAC2BerthType = (index) => {
  const mod = index % 6;
  if (mod === 1 || mod === 3) return "Lower";
  if (mod === 2 || mod === 4) return "Upper";
  if (mod === 5) return "Side Lower";
  return "Side Upper";
};

const getGeneralBerthType = (index) => {
  const mod = index % 6;
  if (mod === 1 || mod === 0) return "Window";
  if (mod === 2 || mod === 5) return "Middle";
  return "Aisle";
};

// Ensure seats are generated for a train, class, and journey date
async function ensureSeatsInitialized(trainId, travelClass, journeyDate) {
  const train = await dbGet("SELECT * FROM trains WHERE id = ?", [trainId]);
  if (!train) throw new Error("Train not found");

  let capacity = 0;
  let prefix = "";

  switch (travelClass) {
    case 'General':
      capacity = train.general_capacity;
      prefix = "G";
      break;
    case 'Sleeper':
      capacity = train.sleeper_capacity;
      prefix = "SL";
      break;
    case 'AC 3':
      capacity = train.ac3_capacity;
      prefix = "3A";
      break;
    case 'AC 2':
      capacity = train.ac2_capacity;
      prefix = "2A";
      break;
    default:
      throw new Error("Invalid travel class");
  }

  // Check if seats already exist
  const existingCount = await dbGet(
    "SELECT COUNT(*) as count FROM seats WHERE train_id = ? AND class = ? AND journey_date = ?",
    [trainId, travelClass, journeyDate]
  );

  if (existingCount.count === 0 && capacity > 0) {
    console.log(`Generating ${capacity} seats for train ${train.number} (${travelClass}) on ${journeyDate}...`);
    
    await dbRun("BEGIN TRANSACTION");
    try {
      for (let i = 1; i <= capacity; i++) {
        const seatNum = `${prefix}-${i}`;
        await dbRun(
          "INSERT INTO seats (train_id, seat_number, class, journey_date, is_booked) VALUES (?, ?, ?, ?, 0)",
          [trainId, seatNum, travelClass, journeyDate]
        );
      }
      await dbRun("COMMIT");
    } catch (insertErr) {
      await dbRun("ROLLBACK");
      console.error("Failed to insert seats, rolling back:", insertErr.message);
      throw insertErr;
    }
  }
}

// ==================== API ENDPOINTS ====================

// 1. User Authentication: REGISTER
app.post('/api/auth/register', async (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!name || !email || !phone || !password) {
    return res.status(400).json({ error: "All profile registration fields are required" });
  }

  try {
    const existing = await dbGet("SELECT * FROM passengers WHERE email = ?", [email.trim().toLowerCase()]);
    if (existing) {
      return res.status(400).json({ error: "Passenger profile with this email is already registered." });
    }

    const result = await dbRun(
      "INSERT INTO passengers (name, email, phone, password) VALUES (?, ?, ?, ?)",
      [name.trim(), email.trim().toLowerCase(), phone.trim(), password]
    );

    res.status(201).json({
      message: "Registration completed successfully!",
      user: {
        id: result.id,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim()
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// 2. User Authentication: LOGIN
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    const user = await dbGet(
      "SELECT * FROM passengers WHERE email = ? AND password = ?",
      [email.trim().toLowerCase(), password]
    );

    if (!user) {
      return res.status(401).json({ error: "Invalid email or login password. Please check your credentials." });
    }

    res.json({
      message: "Login successful!",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// 3. Search Trains
app.get('/api/trains', async (req, res) => {
  try {
    const { source, destination, date } = req.query;
    if (!source || !destination || !date) {
      return res.status(400).json({ error: "Source, destination, and date are required" });
    }

    const trains = await dbAll(
      `SELECT * FROM trains WHERE LOWER(source) = LOWER(?) AND LOWER(destination) = LOWER(?)`,
      [source.trim(), destination.trim()]
    );

    const enrichedTrains = [];
    for (const train of trains) {
      const classes = ['General', 'Sleeper', 'AC 3', 'AC 2'];
      const availability = {};

      for (const cls of classes) {
        let maxCap = 0;
        if (cls === 'General') maxCap = train.general_capacity;
        if (cls === 'Sleeper') maxCap = train.sleeper_capacity;
        if (cls === 'AC 3') maxCap = train.ac3_capacity;
        if (cls === 'AC 2') maxCap = train.ac2_capacity;

        if (maxCap === 0) {
          availability[cls] = { available: 0, total: 0 };
          continue;
        }

        // Initialize seats if not already done
        await ensureSeatsInitialized(train.id, cls, date);

        // Count booked seats
        const bookedCount = await dbGet(
          `SELECT COUNT(*) as count FROM seats WHERE train_id = ? AND class = ? AND journey_date = ? AND is_booked = 1`,
          [train.id, cls, date]
        );

        availability[cls] = {
          available: maxCap - bookedCount.count,
          total: maxCap
        };
      }

      enrichedTrains.push({
        ...train,
        availability
      });
    }

    res.json(enrichedTrains);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// 4. Get Seat Map
app.get('/api/trains/:id/seats', async (req, res) => {
  try {
    const trainId = req.params.id;
    const { class: travelClass, date } = req.query;

    if (!travelClass || !date) {
      return res.status(400).json({ error: "Class and date are required" });
    }

    const train = await dbGet("SELECT * FROM trains WHERE id = ?", [trainId]);
    if (!train) {
      return res.status(404).json({ error: "Train not found" });
    }

    // Initialize seats
    await ensureSeatsInitialized(trainId, travelClass, date);

    // Fetch seats
    const seats = await dbAll(
      `SELECT * FROM seats WHERE train_id = ? AND class = ? AND journey_date = ? ORDER BY id ASC`,
      [trainId, travelClass, date]
    );

    // Attach berth classification
    const mappedSeats = seats.map((seat) => {
      const seatIndex = parseInt(seat.seat_number.split('-')[1]);
      let berthType = "Standard";
      if (travelClass === 'General') berthType = getGeneralBerthType(seatIndex);
      else if (travelClass === 'Sleeper' || travelClass === 'AC 3') berthType = getSleeperBerthType(seatIndex);
      else if (travelClass === 'AC 2') berthType = getAC2BerthType(seatIndex);

      return {
        ...seat,
        berth_type: berthType
      };
    });

    res.json({
      trainName: train.name,
      trainNumber: train.number,
      travelClass,
      journeyDate: date,
      seats: mappedSeats
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Helper: Generate a unique PNR/Booking Reference
function generatePNR() {
  return "PNR" + Math.floor(1000000 + Math.random() * 9000000);
}

// 5. Create Booking (Double-Booking Prevented via SQLite Transactions with BEGIN IMMEDIATE)
app.post('/api/bookings', async (req, res) => {
  const {
    trainId,
    passengerId, // Pass passengerId directly when authenticated
    class: travelClass,
    seatNumber,
    journeyDate
  } = req.body;

  if (!trainId || !passengerId || !travelClass || !seatNumber || !journeyDate) {
    return res.status(400).json({ error: "All booking parameters are required" });
  }

  // Use a strictly serialized write lock inside the DB to block race conditions
  await dbRun("BEGIN IMMEDIATE TRANSACTION");
  
  try {
    // 1. Verify seat exists and check if it is booked
    const seat = await dbGet(
      "SELECT * FROM seats WHERE train_id = ? AND class = ? AND seat_number = ? AND journey_date = ?",
      [trainId, travelClass, seatNumber, journeyDate]
    );

    if (!seat) {
      throw new Error("Specified seat does not exist");
    }

    if (seat.is_booked === 1) {
      throw new Error(`Seat ${seatNumber} has already been reserved by another passenger. Please select another seat.`);
    }

    // 2. Fetch train & fare
    const train = await dbGet("SELECT * FROM trains WHERE id = ?", [trainId]);
    if (!train) {
      throw new Error("Train not found");
    }

    let fare = 0;
    if (travelClass === 'General') fare = train.general_fare;
    if (travelClass === 'Sleeper') fare = train.sleeper_fare;
    if (travelClass === 'AC 3') fare = train.ac3_fare;
    if (travelClass === 'AC 2') fare = train.ac2_fare;

    // 3. Validate passenger profile
    const passenger = await dbGet("SELECT * FROM passengers WHERE id = ?", [passengerId]);
    if (!passenger) {
      throw new Error("User passenger profile not found in database.");
    }

    // 4. Mark seat as booked
    await dbRun(
      "UPDATE seats SET is_booked = 1 WHERE id = ?",
      [seat.id]
    );

    // 5. Create the booking entry
    const pnr = generatePNR();
    const bookingDateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const bResult = await dbRun(
      `INSERT INTO bookings (
        booking_reference, passenger_id, train_id, class, seat_number, journey_date, fare, status, booking_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Confirmed', ?)`,
      [pnr, passengerId, trainId, travelClass, seatNumber, journeyDate, fare, bookingDateStr]
    );

    await dbRun("COMMIT");

    res.status(201).json({
      message: "Reservation confirmed successfully!",
      bookingId: bResult.id,
      pnr: pnr,
      seatNumber: seatNumber,
      class: travelClass,
      fare: fare,
      trainName: train.name,
      trainNumber: train.number,
      departureTime: train.departure_time,
      arrivalTime: train.arrival_time,
      source: train.source,
      destination: train.destination,
      journeyDate: journeyDate,
      passengerName: passenger.name
    });

  } catch (err) {
    await dbRun("ROLLBACK");
    console.error("Booking error, rolling back:", err.message);
    res.status(409).json({ error: err.message });
  }
});

// Helper: Generate a unique Refund ID
function generateRefundRef() {
  return "REF" + Math.floor(1000000 + Math.random() * 9000000);
}

// 6. Cancel Booking
app.post('/api/bookings/:id/cancel', async (req, res) => {
  const bookingId = req.params.id;

  await dbRun("BEGIN IMMEDIATE TRANSACTION");

  try {
    const booking = await dbGet("SELECT * FROM bookings WHERE id = ?", [bookingId]);
    if (!booking) {
      throw new Error("Booking not found");
    }

    if (booking.status === 'Cancelled') {
      throw new Error("This booking has already been cancelled.");
    }

    // Update booking status
    await dbRun("UPDATE bookings SET status = 'Cancelled' WHERE id = ?", [bookingId]);

    // Release seat
    await dbRun(
      "UPDATE seats SET is_booked = 0 WHERE train_id = ? AND class = ? AND seat_number = ? AND journey_date = ?",
      [booking.train_id, booking.class, booking.seat_number, booking.journey_date]
    );

    // Create refund (90% refund)
    const refundAmount = parseFloat((booking.fare * 0.90).toFixed(2));
    const refundRef = generateRefundRef();
    const processedDateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

    await dbRun(
      "INSERT INTO refunds (booking_id, refund_reference, amount, processed_date, status) VALUES (?, ?, ?, ?, 'Processed')",
      [bookingId, refundRef, refundAmount, processedDateStr]
    );

    await dbRun("COMMIT");

    res.json({
      message: "Ticket cancelled successfully. Refund processed.",
      pnr: booking.booking_reference,
      refundRef: refundRef,
      refundAmount: refundAmount,
      clerkCharge: parseFloat((booking.fare * 0.10).toFixed(2))
    });

  } catch (err) {
    await dbRun("ROLLBACK");
    console.error("Cancellation error, rolling back:", err.message);
    res.status(400).json({ error: err.message });
  }
});

// 7. Get Passenger Bookings
app.get('/api/passengers/:email/bookings', async (req, res) => {
  try {
    const email = req.params.email.trim().toLowerCase();

    const passenger = await dbGet("SELECT * FROM passengers WHERE email = ?", [email]);
    if (!passenger) {
      return res.status(404).json({ error: "Passenger profile not found with this email" });
    }

    const bookings = await dbAll(
      `SELECT 
        b.id as booking_id,
        b.booking_reference as pnr,
        b.class,
        b.seat_number,
        b.journey_date,
        b.fare,
        b.status as booking_status,
        b.booking_date,
        t.name as train_name,
        t.number as train_number,
        t.source,
        t.destination,
        t.departure_time,
        t.arrival_time,
        r.refund_reference,
        r.amount as refund_amount,
        r.processed_date as refund_date,
        r.status as refund_status
      FROM bookings b
      JOIN trains t ON b.train_id = t.id
      LEFT JOIN refunds r ON b.id = r.booking_id
      WHERE b.passenger_id = ?
      ORDER BY b.id DESC`,
      [passenger.id]
    );

    res.json({
      passenger: {
        name: passenger.name,
        email: passenger.email,
        phone: passenger.phone
      },
      bookings
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// 8. Admin Analytics
app.get('/api/admin/analytics', async (req, res) => {
  try {
    const trainRevenue = await dbAll(
      `SELECT 
        t.id as train_id,
        t.name,
        t.number,
        t.source,
        t.destination,
        SUM(CASE WHEN b.status = 'Confirmed' THEN b.fare ELSE 0.10 * b.fare END) as revenue,
        COUNT(CASE WHEN b.status = 'Confirmed' THEN 1 END) as active_bookings_count,
        COUNT(CASE WHEN b.status = 'Cancelled' THEN 1 END) as cancelled_bookings_count
      FROM trains t
      LEFT JOIN bookings b ON t.id = b.train_id
      GROUP BY t.id
      ORDER BY revenue DESC`
    );

    const stats = await dbGet(
      `SELECT 
        SUM(CASE WHEN status = 'Confirmed' THEN fare ELSE 0.10 * fare END) as total_revenue,
        COUNT(CASE WHEN status = 'Confirmed' THEN 1 END) as active_bookings,
        COUNT(CASE WHEN status = 'Cancelled' THEN 1 END) as cancelled_bookings,
        COUNT(DISTINCT passenger_id) as total_passengers
      FROM bookings`
    );

    const classOccupancy = await dbAll(
      `SELECT 
        class,
        COUNT(CASE WHEN is_booked = 1 THEN 1 END) as booked_seats,
        COUNT(*) as total_seats,
        ROUND((CAST(COUNT(CASE WHEN is_booked = 1 THEN 1 END) as REAL) / COUNT(*)) * 100, 2) as occupancy_percentage
      FROM seats
      GROUP BY class`
    );

    const recentBookings = await dbAll(
      `SELECT 
        b.id as booking_id,
        b.booking_reference as pnr,
        b.class,
        b.seat_number,
        b.journey_date,
        b.fare,
        b.status,
        b.booking_date,
        p.name as passenger_name,
        p.email as passenger_email,
        t.name as train_name,
        t.number as train_number
      -- Select from bookings, passenger, train
      FROM bookings b
      JOIN passengers p ON b.passenger_id = p.id
      JOIN trains t ON b.train_id = t.id
      ORDER BY b.id DESC
      LIMIT 15`
    );

    res.json({
      totalRevenue: stats.total_revenue || 0,
      activeBookings: stats.active_bookings || 0,
      cancelledBookings: stats.cancelled_bookings || 0,
      totalPassengers: stats.total_passengers || 0,
      trainRevenue,
      classOccupancy,
      recentBookings
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// 9. Reset System Data (For clean demo/testing)
app.post('/api/reset', async (req, res) => {
  try {
    await dbRun("BEGIN TRANSACTION");
    await dbRun("DELETE FROM refunds");
    await dbRun("DELETE FROM bookings");
    await dbRun("DELETE FROM seats");
    await dbRun("DELETE FROM passengers");
    await dbRun("COMMIT");
    res.json({ message: "System database cleared and reset successfully!" });
  } catch (err) {
    await dbRun("ROLLBACK");
    res.status(500).json({ error: err.message });
  }
});

// Health check / index route
app.get('/health', (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// Start Server
app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(`  Mini Railway Reservation System Backend Running`);
  console.log(`  Local Endpoint: http://localhost:${PORT}`);
  console.log(`==================================================`);
});
