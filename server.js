require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Enable JSON parser and static files
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// PostgreSQL connection pool configuration
// Supports production cloud database URLs with SSL, falling back to local PostgreSQL in development
let pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://parth@localhost:5432/railpass',
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err, client) => {
  console.error('Unexpected error on idle PostgreSQL client:', err);
});

// Test connection and initialize tables

pool.connect((err, client, release) => {
  if (err) {
    console.warn('⚠️ Error connecting to primary PostgreSQL database:', err.message);
    if (process.env.DATABASE_URL) {
      console.log('🔌 Running local PostgreSQL database fallback...');
      // Re-initialize pool to local credentials
      pool = new Pool({
        connectionString: 'postgresql://parth@localhost:5432/railpass',
        ssl: false,
      });
      pool.connect((localErr, localClient, localRelease) => {
        if (localErr) {
          console.error('❌ Error connecting to local PostgreSQL fallback:', localErr.stack);
        } else {
          console.log('✅ Connected to local PostgreSQL fallback database successfully at localhost:5432/railpass');
          localRelease();
          initializeDatabase();
        }
      });
    }
  } else {
    console.log('✅ Connected to primary PostgreSQL database successfully');
    release();
    initializeDatabase();
  }
});

// Database schema initialization
async function initializeDatabase() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Create Trains Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS trains (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        number VARCHAR(50) UNIQUE NOT NULL,
        source VARCHAR(100) NOT NULL,
        destination VARCHAR(100) NOT NULL,
        departure_time VARCHAR(10) NOT NULL,
        arrival_time VARCHAR(10) NOT NULL,
        general_capacity INTEGER NOT NULL,
        sleeper_capacity INTEGER NOT NULL,
        ac3_capacity INTEGER NOT NULL,
        ac2_capacity INTEGER NOT NULL,
        general_fare DOUBLE PRECISION NOT NULL,
        sleeper_fare DOUBLE PRECISION NOT NULL,
        ac3_fare DOUBLE PRECISION NOT NULL,
        ac2_fare DOUBLE PRECISION NOT NULL
      )
    `);

    // 2. Create Passengers Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS passengers (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        phone VARCHAR(50) NOT NULL,
        password VARCHAR(255) NOT NULL
      )
    `);

    // 3. Create Seats Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS seats (
        id SERIAL PRIMARY KEY,
        train_id INTEGER NOT NULL REFERENCES trains(id) ON DELETE CASCADE,
        seat_number VARCHAR(50) NOT NULL,
        class VARCHAR(50) NOT NULL,
        journey_date VARCHAR(50) NOT NULL,
        is_booked INTEGER NOT NULL DEFAULT 0,
        CONSTRAINT unique_train_seat_date_class UNIQUE(train_id, seat_number, journey_date, class)
      )
    `);

    // 4. Create Bookings Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        booking_reference VARCHAR(50) UNIQUE NOT NULL,
        passenger_id INTEGER NOT NULL REFERENCES passengers(id) ON DELETE CASCADE,
        train_id INTEGER NOT NULL REFERENCES trains(id) ON DELETE CASCADE,
        class VARCHAR(50) NOT NULL,
        seat_number VARCHAR(50) NOT NULL,
        journey_date VARCHAR(50) NOT NULL,
        fare DOUBLE PRECISION NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'Confirmed', -- Confirmed, Cancelled
        booking_date VARCHAR(50) NOT NULL
      )
    `);

    // 5. Create Refunds Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS refunds (
        id SERIAL PRIMARY KEY,
        booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
        refund_reference VARCHAR(50) UNIQUE NOT NULL,
        amount DOUBLE PRECISION NOT NULL,
        processed_date VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'Processed'
      )
    `);

    await client.query('COMMIT');

    // Seed default trains if empty
    const trainCountRes = await pool.query("SELECT COUNT(*) as count FROM trains");
    const count = parseInt(trainCountRes.rows[0].count);

    if (count === 0) {
      console.log("Seeding expanded train route list into PostgreSQL (including new stations)...");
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
        await pool.query(`
          INSERT INTO trains (
            name, number, source, destination, departure_time, arrival_time,
            general_capacity, sleeper_capacity, ac3_capacity, ac2_capacity,
            general_fare, sleeper_fare, ac3_fare, ac2_fare
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        `, [
          t.name, t.number, t.source, t.destination, t.departure_time, t.arrival_time,
          t.general_capacity, t.sleeper_capacity, t.ac3_capacity, t.ac2_capacity,
          t.general_fare, t.sleeper_fare, t.ac3_fare, t.ac2_fare
        ]);
      }
      console.log("Seeding expanded train route list complete in PostgreSQL.");
    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error during database initialization:', err.message);
  } finally {
    client.release();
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
  const trainRes = await pool.query("SELECT * FROM trains WHERE id = $1", [trainId]);
  const train = trainRes.rows[0];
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
  const existingRes = await pool.query(
    "SELECT COUNT(*) as count FROM seats WHERE train_id = $1 AND class = $2 AND journey_date = $3",
    [trainId, travelClass, journeyDate]
  );
  const existingCount = parseInt(existingRes.rows[0].count);

  if (existingCount === 0 && capacity > 0) {
    console.log(`Generating ${capacity} seats for train ${train.number} (${travelClass}) on ${journeyDate}...`);

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      for (let i = 1; i <= capacity; i++) {
        const seatNum = `${prefix}-${i}`;
        // ON CONFLICT DO NOTHING handles any competing parallel seat seeds safely
        await client.query(
          "INSERT INTO seats (train_id, seat_number, class, journey_date, is_booked) VALUES ($1, $2, $3, $4, 0) ON CONFLICT DO NOTHING",
          [trainId, seatNum, travelClass, journeyDate]
        );
      }
      await client.query("COMMIT");
    } catch (insertErr) {
      await client.query("ROLLBACK");
      console.error("Failed to insert seats, rolling back:", insertErr.message);
      throw insertErr;
    } finally {
      client.release();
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
    const existingRes = await pool.query("SELECT * FROM passengers WHERE email = $1", [email.trim().toLowerCase()]);
    if (existingRes.rows.length > 0) {
      return res.status(400).json({ error: "Passenger profile with this email is already registered." });
    }

    const result = await pool.query(
      "INSERT INTO passengers (name, email, phone, password) VALUES ($1, $2, $3, $4) RETURNING id",
      [name.trim(), email.trim().toLowerCase(), phone.trim(), password]
    );

    res.status(201).json({
      message: "Registration completed successfully!",
      user: {
        id: result.rows[0].id,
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
    const userRes = await pool.query(
      "SELECT * FROM passengers WHERE email = $1 AND password = $2",
      [email.trim().toLowerCase(), password]
    );
    const user = userRes.rows[0];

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

    const trainsRes = await pool.query(
      `SELECT * FROM trains WHERE LOWER(source) = LOWER($1) AND LOWER(destination) = LOWER($2)`,
      [source.trim(), destination.trim()]
    );
    const trains = trainsRes.rows;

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
        const bookedRes = await pool.query(
          `SELECT COUNT(*) as count FROM seats WHERE train_id = $1 AND class = $2 AND journey_date = $3 AND is_booked = 1`,
          [train.id, cls, date]
        );

        availability[cls] = {
          available: maxCap - parseInt(bookedRes.rows[0].count),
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

    const trainRes = await pool.query("SELECT * FROM trains WHERE id = $1", [trainId]);
    const train = trainRes.rows[0];
    if (!train) {
      return res.status(404).json({ error: "Train not found" });
    }

    // Initialize seats
    await ensureSeatsInitialized(trainId, travelClass, date);

    // Fetch seats
    const seatsRes = await pool.query(
      `SELECT * FROM seats WHERE train_id = $1 AND class = $2 AND journey_date = $3 ORDER BY id ASC`,
      [trainId, travelClass, date]
    );
    const seats = seatsRes.rows;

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

// 5. Create Booking (Double-Booking Prevented via PostgreSQL SELECT ... FOR UPDATE Row Locks)
app.post('/api/bookings', async (req, res) => {
  const {
    trainId,
    passengerId,
    class: travelClass,
    seatNumber,
    journeyDate
  } = req.body;

  if (!trainId || !passengerId || !travelClass || !seatNumber || !journeyDate) {
    return res.status(400).json({ error: "All booking parameters are required" });
  }

  // Acquire dedicated transaction client from pool for locks
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Lock the specific seat row inside PostgreSQL immediately using FOR UPDATE
    // This blocks any other concurrent process from reading or modifying this seat row until we commit or rollback!
    const seatRes = await client.query(
      "SELECT * FROM seats WHERE train_id = $1 AND class = $2 AND seat_number = $3 AND journey_date = $4 FOR UPDATE",
      [trainId, travelClass, seatNumber, journeyDate]
    );
    const seat = seatRes.rows[0];

    if (!seat) {
      throw new Error("Specified seat does not exist");
    }

    if (seat.is_booked === 1) {
      throw new Error(`Seat ${seatNumber} has already been reserved by another passenger. Please select another seat.`);
    }

    // 2. Fetch train & fare
    const trainRes = await client.query("SELECT * FROM trains WHERE id = $1", [trainId]);
    const train = trainRes.rows[0];
    if (!train) {
      throw new Error("Train not found");
    }

    let fare = 0;
    if (travelClass === 'General') fare = train.general_fare;
    if (travelClass === 'Sleeper') fare = train.sleeper_fare;
    if (travelClass === 'AC 3') fare = train.ac3_fare;
    if (travelClass === 'AC 2') fare = train.ac2_fare;

    // 3. Validate passenger profile
    const passengerRes = await client.query("SELECT * FROM passengers WHERE id = $1", [passengerId]);
    const passenger = passengerRes.rows[0];
    if (!passenger) {
      throw new Error("User passenger profile not found in database.");
    }

    // 4. Mark seat as booked
    await client.query(
      "UPDATE seats SET is_booked = 1 WHERE id = $1",
      [seat.id]
    );

    // 5. Create the booking entry
    const pnr = generatePNR();
    const bookingDateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const bResult = await client.query(
      `INSERT INTO bookings (
        booking_reference, passenger_id, train_id, class, seat_number, journey_date, fare, status, booking_date
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'Confirmed', $8) RETURNING id`,
      [pnr, passengerId, trainId, travelClass, seatNumber, journeyDate, fare, bookingDateStr]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Reservation confirmed successfully!",
      bookingId: bResult.rows[0].id,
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
    await client.query("ROLLBACK");
    console.error("Booking transactional error, rolling back:", err.message);
    res.status(409).json({ error: err.message });
  } finally {
    client.release();
  }
});

// Helper: Generate a unique Refund ID
function generateRefundRef() {
  return "REF" + Math.floor(1000000 + Math.random() * 9000000);
}

// 6. Cancel Booking
app.post('/api/bookings/:id/cancel', async (req, res) => {
  const bookingId = req.params.id;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Acquire lock on the booking row immediately
    const bookingRes = await client.query("SELECT * FROM bookings WHERE id = $1 FOR UPDATE", [bookingId]);
    const booking = bookingRes.rows[0];

    if (!booking) {
      throw new Error("Booking not found");
    }

    if (booking.status === 'Cancelled') {
      throw new Error("This booking has already been cancelled.");
    }

    // Update booking status
    await client.query("UPDATE bookings SET status = 'Cancelled' WHERE id = $1", [bookingId]);

    // Release seat
    await client.query(
      "UPDATE seats SET is_booked = 0 WHERE train_id = $1 AND class = $2 AND seat_number = $3 AND journey_date = $4",
      [booking.train_id, booking.class, booking.seat_number, booking.journey_date]
    );

    // Create refund (90% refund)
    const refundAmount = parseFloat((booking.fare * 0.90).toFixed(2));
    const refundRef = generateRefundRef();
    const processedDateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

    await client.query(
      "INSERT INTO refunds (booking_id, refund_reference, amount, processed_date, status) VALUES ($1, $2, $3, $4, 'Processed')",
      [bookingId, refundRef, refundAmount, processedDateStr]
    );

    await client.query("COMMIT");

    res.json({
      message: "Ticket cancelled successfully. Refund processed.",
      pnr: booking.booking_reference,
      refundRef: refundRef,
      refundAmount: refundAmount,
      clerkCharge: parseFloat((booking.fare * 0.10).toFixed(2))
    });

  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Cancellation error, rolling back:", err.message);
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

// 7. Get Passenger Bookings
app.get('/api/passengers/:email/bookings', async (req, res) => {
  try {
    const email = req.params.email.trim().toLowerCase();

    const passengerRes = await pool.query("SELECT * FROM passengers WHERE email = $1", [email]);
    const passenger = passengerRes.rows[0];
    if (!passenger) {
      return res.status(404).json({ error: "Passenger profile not found with this email" });
    }

    const bookingsRes = await pool.query(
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
      WHERE b.passenger_id = $1
      ORDER BY b.id DESC`,
      [passenger.id]
    );

    res.json({
      passenger: {
        name: passenger.name,
        email: passenger.email,
        phone: passenger.phone
      },
      bookings: bookingsRes.rows
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// 8. Admin Analytics (PostgreSQL Syntax Compliant Aggregates)
app.get('/api/admin/analytics', async (req, res) => {
  try {
    const trainRevenueRes = await pool.query(
      `SELECT 
        t.id as train_id,
        t.name,
        t.number,
        t.source,
        t.destination,
        COALESCE(SUM(CASE WHEN b.status = 'Confirmed' THEN b.fare ELSE 0.10 * b.fare END), 0) as revenue,
        COUNT(CASE WHEN b.status = 'Confirmed' THEN 1 END) as active_bookings_count,
        COUNT(CASE WHEN b.status = 'Cancelled' THEN 1 END) as cancelled_bookings_count
      FROM trains t
      LEFT JOIN bookings b ON t.id = b.train_id
      GROUP BY t.id, t.name, t.number, t.source, t.destination
      ORDER BY revenue DESC`
    );

    const statsRes = await pool.query(
      `SELECT 
        COALESCE(SUM(CASE WHEN status = 'Confirmed' THEN fare ELSE 0.10 * fare END), 0) as total_revenue,
        COUNT(CASE WHEN status = 'Confirmed' THEN 1 END) as active_bookings,
        COUNT(CASE WHEN status = 'Cancelled' THEN 1 END) as cancelled_bookings,
        COUNT(DISTINCT passenger_id) as total_passengers
      FROM bookings`
    );
    const stats = statsRes.rows[0];

    const classOccupancyRes = await pool.query(
      `SELECT 
        class,
        COUNT(CASE WHEN is_booked = 1 THEN 1 END) as booked_seats,
        COUNT(*) as total_seats,
        ROUND((COUNT(CASE WHEN is_booked = 1 THEN 1 END)::NUMERIC / COUNT(*)) * 100, 2) as occupancy_percentage
      FROM seats
      GROUP BY class`
    );

    const recentBookingsRes = await pool.query(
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
      FROM bookings b
      JOIN passengers p ON b.passenger_id = p.id
      JOIN trains t ON b.train_id = t.id
      ORDER BY b.id DESC
      LIMIT 15`
    );

    res.json({
      totalRevenue: parseFloat(stats.total_revenue) || 0,
      activeBookings: parseInt(stats.active_bookings) || 0,
      cancelledBookings: parseInt(stats.cancelled_bookings) || 0,
      totalPassengers: parseInt(stats.total_passengers) || 0,
      trainRevenue: trainRevenueRes.rows,
      classOccupancy: classOccupancyRes.rows.map(row => ({
        class: row.class,
        booked_seats: parseInt(row.booked_seats),
        total_seats: parseInt(row.total_seats),
        occupancy_percentage: parseFloat(row.occupancy_percentage) || 0
      })),
      recentBookings: recentBookingsRes.rows.map(row => ({
        ...row,
        fare: parseFloat(row.fare)
      }))
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// 9. Reset System Data (For clean demo/testing)
app.post('/api/reset', async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM refunds");
    await client.query("DELETE FROM bookings");
    await client.query("DELETE FROM seats");
    await client.query("DELETE FROM passengers");
    await client.query("COMMIT");
    res.json({ message: "System database cleared and reset successfully!" });
  } catch (err) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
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
  console.log(`  Database Engine: PostgreSQL (localhost:5432)`);
  console.log(`  Local Endpoint: http://localhost:${PORT}`);
  console.log(`==================================================`);
});
