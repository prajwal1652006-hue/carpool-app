const express = require('express');
const path = require('path');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
// Load dotenv only in development (Railway uses environment variables directly)
if (process.env.NODE_ENV !== 'production') {
  require('dotenv').config();
}
const { pool, initializeDatabase } = require('./db');

const app = express();
// Railway sets PORT environment variable - use it directly
// Fallback to 3124 only for local development
const port = process.env.PORT || 3124;

// JWT Secret - In production, use environment variable
const JWT_SECRET = process.env.JWT_SECRET || 'carpool_secret_key_2024_secure';
const JWT_EXPIRES_IN = '7d';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ============================================
// DATA HELPERS - MySQL Database
// ============================================

// Users helpers
async function getUserById(id) {
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
    return rows[0] || null;
  } catch (error) {
    console.error('Error getting user by id:', error);
    return null;
  }
}

async function getUserByEmail(email) {
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [email]);
    return rows[0] || null;
  } catch (error) {
    console.error('Error getting user by email:', error);
    return null;
  }
}

async function createUser(user) {
  try {
    await pool.query(
      'INSERT INTO users (id, name, email, phone, password, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [user.id, user.name, user.email, user.phone || '', user.password, user.createdAt, user.updatedAt]
    );
    return user;
  } catch (error) {
    console.error('Error creating user:', error);
    throw error;
  }
}

// Rides helpers
async function getRides() {
  try {
    const [rows] = await pool.query('SELECT * FROM rides');
    return rows.map(parseRide);
  } catch (error) {
    console.error('Error getting rides:', error);
    return [];
  }
}

async function getRideById(id) {
  try {
    const [rows] = await pool.query('SELECT * FROM rides WHERE id = ?', [id]);
    return rows[0] ? parseRide(rows[0]) : null;
  } catch (error) {
    console.error('Error getting ride by id:', error);
    return null;
  }
}

async function createRide(ride) {
  try {
    await pool.query(
      `INSERT INTO rides (id, userId, driverName, name, phone, start, end, startLat, startLng, endLat, endLng, 
       routeGeometry, routeDistance, routeDuration, seatsLeft, totalSeats, pricePerSeat, time, car, status, 
       passengers, createdAt, updatedAt) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        ride.id, ride.userId, ride.driverName, ride.name, ride.phone || '', ride.start, ride.end,
        ride.startLat || null, ride.startLng || null, ride.endLat || null, ride.endLng || null,
        JSON.stringify(ride.routeGeometry || null), ride.routeDistance || null, ride.routeDuration || null,
        ride.seatsLeft, ride.totalSeats, ride.pricePerSeat || 0, ride.time || null, ride.car || '',
        ride.status || 'active', JSON.stringify(ride.passengers || []), ride.createdAt, ride.updatedAt
      ]
    );
    return ride;
  } catch (error) {
    console.error('Error creating ride:', error);
    throw error;
  }
}

async function updateRide(id, updates) {
  try {
    const fields = [];
    const values = [];
    
    Object.keys(updates).forEach(key => {
      if (key === 'routeGeometry' || key === 'passengers') {
        fields.push(`${key} = ?`);
        values.push(JSON.stringify(updates[key]));
      } else {
        fields.push(`${key} = ?`);
        values.push(updates[key]);
      }
    });
    
    if (fields.length === 0) return;
    
    values.push(id);
    await pool.query(`UPDATE rides SET ${fields.join(', ')} WHERE id = ?`, values);
  } catch (error) {
    console.error('Error updating ride:', error);
    throw error;
  }
}

function parseRide(row) {
  return {
    ...row,
    routeGeometry: row.routeGeometry ? (typeof row.routeGeometry === 'string' ? JSON.parse(row.routeGeometry) : row.routeGeometry) : null,
    passengers: row.passengers ? (typeof row.passengers === 'string' ? JSON.parse(row.passengers) : row.passengers) : [],
    seatsLeft: Number(row.seatsLeft),
    totalSeats: Number(row.totalSeats),
    pricePerSeat: Number(row.pricePerSeat) || 0,
    startLat: row.startLat ? Number(row.startLat) : null,
    startLng: row.startLng ? Number(row.startLng) : null,
    endLat: row.endLat ? Number(row.endLat) : null,
    endLng: row.endLng ? Number(row.endLng) : null,
    routeDistance: row.routeDistance ? Number(row.routeDistance) : null,
    routeDuration: row.routeDuration ? Number(row.routeDuration) : null
  };
}

// Bookings helpers
async function getBookings() {
  try {
    const [rows] = await pool.query('SELECT * FROM bookings');
    return rows;
  } catch (error) {
    console.error('Error getting bookings:', error);
    return [];
  }
}

async function getBookingById(id) {
  try {
    const [rows] = await pool.query('SELECT * FROM bookings WHERE id = ?', [id]);
    return rows[0] || null;
  } catch (error) {
    console.error('Error getting booking by id:', error);
    return null;
  }
}

async function createBooking(booking) {
  try {
    await pool.query(
      `INSERT INTO bookings (id, rideId, passengerId, passengerName, passengerPhone, driverName, driverPhone, 
       start, end, time, pricePerSeat, status, createdAt, updatedAt) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        booking.id, booking.rideId, booking.passengerId, booking.passengerName, booking.passengerPhone || '',
        booking.driverName, booking.driverPhone || '', booking.start, booking.end, booking.time || null,
        booking.pricePerSeat || 0, booking.status || 'confirmed', booking.createdAt, booking.updatedAt
      ]
    );
    return booking;
  } catch (error) {
    console.error('Error creating booking:', error);
    throw error;
  }
}

async function updateBooking(id, updates) {
  try {
    const fields = [];
    const values = [];
    
    Object.keys(updates).forEach(key => {
      fields.push(`${key} = ?`);
      values.push(updates[key]);
    });
    
    if (fields.length === 0) return;
    
    values.push(id);
    await pool.query(`UPDATE bookings SET ${fields.join(', ')} WHERE id = ?`, values);
  } catch (error) {
    console.error('Error updating booking:', error);
    throw error;
  }
}

// ============================================
// AUTHENTICATION MIDDLEWARE
// ============================================

/**
 * JWT Authentication Middleware
 * Verifies JWT token and attaches user to request
 * Can be used to protect routes
 */
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
  
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  
  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    
    // Attach user info to request
    req.user = decoded;
    next();
  });
}

/**
 * Optional Authentication Middleware
 * Attaches user if token provided, but doesn't require it
 */
function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (token) {
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (!err) {
        req.user = decoded;
      }
    });
  }
  next();
}

// Helper function to validate email
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Generate JWT token
function generateToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

// ============================================
// AUTHENTICATION ENDPOINTS
// ============================================

/**
 * POST /api/auth/signup
 * Register a new user with bcrypt password hashing
 */
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    
    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    
    if (name.trim().length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters long' });
    }
    
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }
    
    // Check if user exists
    const existingUser = await getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }
    
    // Hash password with bcrypt (10 salt rounds)
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create user object
    const newUser = {
      id: String(Date.now()),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone || '',
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    await createUser(newUser);
    
    // Generate JWT token
    const token = generateToken(newUser);
    
    res.json({
      success: true,
      token: token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone
      }
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Server error during signup' });
  }
});

/**
 * POST /api/auth/login
 * Authenticate user and return JWT token
 */
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    
    // Find user
    const user = await getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    // Verify password with bcrypt
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    // Generate JWT token
    const token = generateToken(user);
    
    res.json({
      success: true,
      token: token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || ''
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

/**
 * POST /api/auth/logout
 * Client-side logout (JWT is stateless)
 */
app.post('/api/auth/logout', (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

/**
 * GET /api/auth/me
 * Get current user profile (protected route)
 */
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || ''
      }
    });
  } catch (error) {
    console.error('Error getting user:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ============================================
// NON-PREFIXED AUTH ROUTES (for frontend compatibility)
// These mirror the /api/auth/* routes
// ============================================

app.post('/auth/signup', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
  
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    
    if (name.trim().length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters long' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const existingUser = await getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    
    const newUser = {
      id: String(Date.now()),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone || '',
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    await createUser(newUser);
    
    const token = generateToken(newUser);

    res.json({ 
      success: true, 
      token: token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone
      }
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Server error during signup' });
  }
});

app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
  
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    
    const user = await getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    const token = generateToken(user);

    res.json({ 
      success: true, 
      token: token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || ''
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

app.post('/auth/logout', (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

app.get('/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || ''
      }
    });
  } catch (error) {
    console.error('Error getting user:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ============================================
// RIDE HELPER FUNCTIONS
// ============================================

/**
 * Check if a ride has expired (time has passed)
 */
function isRideExpired(ride) {
  if (!ride.time) return false;
  const rideTime = new Date(ride.time);
  const now = new Date();
  return rideTime < now;
}

/**
 * Check if a time is in the future
 */
function isFutureTime(timeString) {
  if (!timeString) return false;
  const rideTime = new Date(timeString);
  const now = new Date();
  return rideTime > now;
}

// ============================================
// NON-PREFIXED RIDES ROUTES (for frontend compatibility)
// ============================================

/**
 * POST /rides/create
 * Create a new ride (protected)
 */
app.post('/rides/create', authenticateToken, async (req, res) => {
  try {
    const data = req.body;
    
    console.log('Received ride data:', data); // Log for debugging
    
    if (!data.start || !data.end) {
      return res.status(400).json({ error: 'Start and end locations are required' });
    }
    
    if (!data.seatsLeft || data.seatsLeft < 1) {
      return res.status(400).json({ error: 'At least 1 seat must be available' });
    }
    
    if (data.time && !isFutureTime(data.time)) {
      return res.status(400).json({ error: 'Ride time must be in the future' });
    }
    
    const now = new Date();
    const ride = {
      id: String(Date.now()),
      userId: req.user.id,
      driverName: req.user.name,
      name: data.name || req.user.name,
      phone: data.phone || '',
      start: data.start.trim(),
      end: data.end.trim(),
      startLat: data.startLat || null,
      startLng: data.startLng || null,
      endLat: data.endLat || null,
      endLng: data.endLng || null,
      routeGeometry: data.routeGeometry || null,
      routeDistance: data.routeDistance || null,
      routeDuration: data.routeDuration || null,
      seatsLeft: Number(data.seatsLeft) || 1,
      totalSeats: Number(data.seatsLeft) || 1,
      pricePerSeat: Number(data.pricePerSeat) || 0,
      time: data.time || null,
      car: data.car || '',
      status: 'active',
      passengers: [],
      createdAt: now,
      updatedAt: now
    };
    
    await createRide(ride);
    
    console.log('Ride created successfully:', ride.id);
    res.json({ success: true, rideId: ride.id, ride: ride });
  } catch (error) {
    console.error('Error creating ride:', error);
    res.status(500).json({ error: 'Server error creating ride' });
  }
});

/**
 * POST /rides
 * Create a new ride (legacy, optional auth)
 */
app.post('/rides', optionalAuth, async (req, res) => {
  try {
    const data = req.body;
    
    console.log('Received ride data (legacy):', data);
    
    if (!data.start || !data.end) {
      return res.status(400).json({ error: 'Start and end locations are required' });
    }
    
    if (data.time && !isFutureTime(data.time)) {
      return res.status(400).json({ error: 'Ride time must be in the future' });
    }
    
    const now = new Date();
    const ride = {
      id: data.id || String(Date.now()),
      userId: req.user?.id || null,
      driverName: req.user?.name || data.name || 'Anonymous',
      name: data.name || req.user?.name || 'Anonymous',
      phone: data.phone || '',
      start: data.start.trim(),
      end: data.end.trim(),
      startLat: data.startLat || null,
      startLng: data.startLng || null,
      endLat: data.endLat || null,
      endLng: data.endLng || null,
      routeGeometry: data.routeGeometry || null,
      routeDistance: data.routeDistance || null,
      routeDuration: data.routeDuration || null,
      seatsLeft: Number(data.seatsLeft) || 1,
      totalSeats: Number(data.seatsLeft) || 1,
      pricePerSeat: Number(data.pricePerSeat) || 0,
      time: data.time || null,
      car: data.car || '',
      status: 'active',
      passengers: [],
      createdAt: now,
      updatedAt: now
    };
    
    await createRide(ride);
    
    console.log('Ride created successfully (legacy):', ride.id);
    res.json({ success: true, rideId: ride.id, ride: ride });
  } catch (error) {
    console.error('Error creating ride:', error);
    res.status(500).json({ error: 'Server error creating ride' });
  }
});

// ============================================
// RIDES ENDPOINTS (with /api prefix)
// ============================================

/**
 * GET /api/rides
 * Get all active rides with optional filters
 */
app.get('/api/rides', async (req, res) => {
  try {
    const { start, end, date } = req.query;
    
    // Build query
    let query = `SELECT * FROM rides WHERE status != 'cancelled_by_driver'`;
    const params = [];
    
    // Filter by start location
    if (start) {
      query += ` AND LOWER(start) LIKE ?`;
      params.push(`%${start.toLowerCase()}%`);
    }
    
    // Filter by end location
    if (end) {
      query += ` AND LOWER(end) LIKE ?`;
      params.push(`%${end.toLowerCase()}%`);
    }
    
    // Filter by date
    if (date) {
      query += ` AND DATE(time) = ?`;
      params.push(date);
    }
    
    // Exclude expired rides
    query += ` AND (time IS NULL OR time > NOW())`;
    
    // Sort by time (upcoming first)
    query += ` ORDER BY time ASC, createdAt DESC`;
    
    const [rows] = await pool.query(query, params);
    const rides = rows.map(parseRide);
    
    res.json(rides);
  } catch (error) {
    console.error('Error getting rides:', error);
    res.status(500).json({ error: 'Server error getting rides' });
  }
});

/**
 * GET /api/rides/search
 * Advanced search for rides near a route
 */
app.get('/api/rides/search', async (req, res) => {
  try {
    const { startLat, startLng, endLat, endLng, radius } = req.query;
    
    // Build base query for active, non-expired rides with available seats
    let query = `SELECT * FROM rides 
                 WHERE status != 'cancelled_by_driver' 
                 AND seatsLeft > 0 
                 AND (time IS NULL OR time > NOW())`;
    const params = [];
    
    const [rows] = await pool.query(query, params);
    let filteredRides = rows.map(parseRide);
    
    // If coordinates provided, filter by proximity
    if (startLat && startLng && endLat && endLng) {
      const searchRadius = parseFloat(radius) || 10; // Default 10km radius
      
      filteredRides = filteredRides.filter(r => {
        if (!r.startLat || !r.startLng || !r.endLat || !r.endLng) return false;
        
        // Calculate distance between search start and ride start
        const startDist = getDistanceKm(
          parseFloat(startLat), parseFloat(startLng),
          r.startLat, r.startLng
        );
        
        // Calculate distance between search end and ride end
        const endDist = getDistanceKm(
          parseFloat(endLat), parseFloat(endLng),
          r.endLat, r.endLng
        );
        
        return startDist <= searchRadius && endDist <= searchRadius;
      });
    }
    
    res.json(filteredRides);
  } catch (error) {
    console.error('Error searching rides:', error);
    res.status(500).json({ error: 'Server error searching rides' });
  }
});

/**
 * POST /api/rides/create
 * Create a new ride (protected - requires login)
 */
app.post('/api/rides/create', authenticateToken, async (req, res) => {
  try {
    const data = req.body;
    
    // Validation
    if (!data.start || !data.end) {
      return res.status(400).json({ error: 'Start and end locations are required' });
    }
    
    if (!data.seatsLeft || data.seatsLeft < 1) {
      return res.status(400).json({ error: 'At least 1 seat must be available' });
    }
    
    // Validate ride time is in the future
    if (data.time && !isFutureTime(data.time)) {
      return res.status(400).json({ error: 'Ride time must be in the future' });
    }
    
    const now = new Date();
    // Create ride object with route geometry
    const ride = {
      id: String(Date.now()),
      
      // Driver info (linked to authenticated user)
      userId: req.user.id,
      driverName: req.user.name,
      name: data.name || req.user.name,
      phone: data.phone || '',
      
      // Route info
      start: data.start.trim(),
      end: data.end.trim(),
      startLat: data.startLat || null,
      startLng: data.startLng || null,
      endLat: data.endLat || null,
      endLng: data.endLng || null,
      
      // Route geometry
      routeGeometry: data.routeGeometry || null,
      routeDistance: data.routeDistance || null,
      routeDuration: data.routeDuration || null,
      
      // Ride details
      seatsLeft: Number(data.seatsLeft) || 1,
      totalSeats: Number(data.seatsLeft) || 1,
      pricePerSeat: Number(data.pricePerSeat) || 0,
      time: data.time || null,
      car: data.car || '',
      
      // Status tracking
      status: 'active', // active, completed, cancelled_by_driver
      passengers: [],
      
      // Timestamps
      createdAt: now,
      updatedAt: now
    };
    
    await createRide(ride);
    
    res.json({ success: true, ride: ride });
  } catch (error) {
    console.error('Error creating ride:', error);
    res.status(500).json({ error: 'Server error creating ride' });
  }
});

// Legacy endpoint for backward compatibility
app.post('/api/rides', optionalAuth, async (req, res) => {
  try {
    const data = req.body;
    
    if (!data.start || !data.end) {
      return res.status(400).json({ error: 'Start and end locations are required' });
    }
    
    // Validate ride time is in the future
    if (data.time && !isFutureTime(data.time)) {
      return res.status(400).json({ error: 'Ride time must be in the future' });
    }
    
    const now = new Date();
    const ride = {
      id: data.id || String(Date.now()),
      userId: req.user?.id || null,
      driverName: req.user?.name || data.name || 'Anonymous',
      name: data.name || req.user?.name || 'Anonymous',
      phone: data.phone || '',
      start: data.start.trim(),
      end: data.end.trim(),
      startLat: data.startLat || null,
      startLng: data.startLng || null,
      endLat: data.endLat || null,
      endLng: data.endLng || null,
      routeGeometry: data.routeGeometry || null,
      routeDistance: data.routeDistance || null,
      routeDuration: data.routeDuration || null,
      seatsLeft: Number(data.seatsLeft) || 1,
      totalSeats: Number(data.seatsLeft) || 1,
      pricePerSeat: Number(data.pricePerSeat) || 0,
      time: data.time || null,
      car: data.car || '',
      status: 'active',
      passengers: [],
      createdAt: now,
      updatedAt: now
    };
    
    await createRide(ride);
    
    res.json({ success: true, ride: ride });
  } catch (error) {
    console.error('Error creating ride:', error);
    res.status(500).json({ error: 'Server error creating ride' });
  }
});

/**
 * GET /api/rides/:id
 * Get a specific ride by ID
 */
app.get('/api/rides/:id', async (req, res) => {
  try {
    const ride = await getRideById(req.params.id);
    
    if (!ride) {
      return res.status(404).json({ error: 'Ride not found' });
    }
    
    res.json(ride);
  } catch (error) {
    console.error('Error getting ride:', error);
    res.status(500).json({ error: 'Server error getting ride' });
  }
});

/**
 * POST /api/rides/:id/cancel
 * Cancel a ride (driver only)
 */
app.post('/api/rides/:id/cancel', authenticateToken, async (req, res) => {
  try {
    const ride = await getRideById(req.params.id);
    
    if (!ride) {
      return res.status(404).json({ error: 'Ride not found' });
    }
    
    // Verify ownership
    if (ride.userId !== req.user.id) {
      return res.status(403).json({ error: 'Only the driver can cancel this ride' });
    }
    
    // Check if already cancelled or completed
    if (ride.status === 'cancelled_by_driver') {
      return res.status(400).json({ error: 'Ride is already cancelled' });
    }
    
    if (ride.status === 'completed') {
      return res.status(400).json({ error: 'Cannot cancel a completed ride' });
    }
    
    const now = new Date();
    // Cancel the ride
    await updateRide(ride.id, {
      status: 'cancelled_by_driver',
      cancelledAt: now,
      updatedAt: now
    });
    
    // Auto-cancel all related bookings
    await pool.query(
      `UPDATE bookings SET status = 'cancelled_by_driver', cancelledAt = ?, updatedAt = ? 
       WHERE rideId = ? AND status = 'confirmed'`,
      [now, now, ride.id]
    );
    
    const updatedRide = await getRideById(ride.id);
    
    res.json({
      success: true,
      message: 'Ride cancelled successfully',
      ride: updatedRide
    });
  } catch (error) {
    console.error('Error cancelling ride:', error);
    res.status(500).json({ error: 'Server error cancelling ride' });
  }
});

/**
 * POST /api/rides/:id/join
 * Book a seat on a ride (creates a booking)
 */
app.post('/api/rides/:id/join', optionalAuth, async (req, res) => {
  try {
    const ride = await getRideById(req.params.id);
    
    if (!ride) {
      return res.status(404).json({ error: 'Ride not found' });
    }
    
    // Check ride status
    if (ride.status === 'cancelled_by_driver') {
      return res.status(400).json({ error: 'This ride has been cancelled' });
    }
    
    if (ride.status === 'completed') {
      return res.status(400).json({ error: 'This ride has already been completed' });
    }
    
    // Check if ride has expired
    if (isRideExpired(ride)) {
      return res.status(400).json({ error: 'This ride has expired and cannot be booked' });
    }
    
    // Get passenger info
    const passengerId = req.user?.id || null;
    const passengerName = req.user?.name || req.body.passengerName || 'Guest';
    const passengerPhone = req.body.passengerPhone || '';
    
    // Prevent self-booking: driver cannot book their own ride
    if (passengerId && ride.userId && passengerId === ride.userId) {
      return res.status(400).json({ error: 'You cannot book your own ride' });
    }
    
    // Check seat availability
    if (ride.seatsLeft <= 0) {
      return res.status(400).json({ error: 'No seats available' });
    }
    
    // Check if user already booked this ride
    if (passengerId) {
      const [existingBookings] = await pool.query(
        'SELECT * FROM bookings WHERE rideId = ? AND passengerId = ? AND status = ?',
        [ride.id, passengerId, 'confirmed']
      );
      
      if (existingBookings.length > 0) {
        return res.status(400).json({ error: 'You have already booked this ride' });
      }
    }
    
    const now = new Date();
    // Create booking record
    const booking = {
      id: String(Date.now()),
      rideId: ride.id,
      passengerId: passengerId,
      passengerName: passengerName,
      passengerPhone: passengerPhone,
      
      // Store ride snapshot for reference
      driverName: ride.driverName || ride.name,
      driverPhone: ride.phone || '',
      start: ride.start,
      end: ride.end,
      time: ride.time,
      pricePerSeat: ride.pricePerSeat,
      
      status: 'confirmed',
      createdAt: now,
      updatedAt: now
    };
    
    await createBooking(booking);
    
    // Decrement seats and update passengers list
    const passengers = ride.passengers || [];
    passengers.push({
      bookingId: booking.id,
      userId: passengerId,
      name: passengerName,
      phone: passengerPhone,
      joinedAt: now
    });
    
    await updateRide(ride.id, {
      seatsLeft: ride.seatsLeft - 1,
      passengers: passengers,
      updatedAt: now
    });
    
    const updatedRide = await getRideById(ride.id);
    
    res.json({
      success: true,
      booking: booking,
      seatsLeft: updatedRide.seatsLeft,
      ride: updatedRide
    });
  } catch (error) {
    console.error('Error joining ride:', error);
    res.status(500).json({ error: 'Server error joining ride' });
  }
});

// ============================================
// BOOKINGS ENDPOINTS
// ============================================

/**
 * GET /api/bookings
 * Get user's bookings (protected)
 */
app.get('/api/bookings', authenticateToken, async (req, res) => {
  try {
    const [bookings] = await pool.query(
      'SELECT * FROM bookings WHERE passengerId = ? ORDER BY createdAt DESC',
      [req.user.id]
    );
    
    // Attach current ride info to each booking
    const userBookings = await Promise.all(bookings.map(async (booking) => {
      const ride = await getRideById(booking.rideId);
      return {
        ...booking,
        ride: ride || null
      };
    }));
    
    res.json(userBookings);
  } catch (error) {
    console.error('Error getting bookings:', error);
    res.status(500).json({ error: 'Server error getting bookings' });
  }
});

/**
 * GET /api/bookings/:id
 * Get a specific booking
 */
app.get('/api/bookings/:id', authenticateToken, async (req, res) => {
  try {
    const booking = await getBookingById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    // Verify ownership
    if (booking.passengerId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Attach ride info
    const ride = await getRideById(booking.rideId);
    
    res.json({
      ...booking,
      ride: ride || null
    });
  } catch (error) {
    console.error('Error getting booking:', error);
    res.status(500).json({ error: 'Server error getting booking' });
  }
});

/**
 * POST /api/bookings/:id/cancel
 * Cancel a booking (passenger)
 */
app.post('/api/bookings/:id/cancel', authenticateToken, async (req, res) => {
  try {
    const booking = await getBookingById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    // Verify ownership
    if (booking.passengerId !== req.user.id) {
      return res.status(403).json({ error: 'Only the passenger can cancel this booking' });
    }
    
    // Check if already cancelled
    if (booking.status !== 'confirmed') {
      return res.status(400).json({ error: 'Booking cannot be cancelled' });
    }
    
    const now = new Date();
    // Cancel booking
    await updateBooking(booking.id, {
      status: 'cancelled_by_passenger',
      cancelledAt: now,
      updatedAt: now
    });
    
    // Restore seat on the ride
    const ride = await getRideById(booking.rideId);
    if (ride && ride.status === 'active') {
      // Remove from passengers list
      const passengers = (ride.passengers || []).filter(p =>
        p.bookingId !== booking.id
      );
      
      await updateRide(ride.id, {
        seatsLeft: ride.seatsLeft + 1,
        passengers: passengers,
        updatedAt: now
      });
    }
    
    const updatedBooking = await getBookingById(booking.id);
    
    res.json({
      success: true,
      message: 'Booking cancelled successfully',
      booking: updatedBooking
    });
  } catch (error) {
    console.error('Error cancelling booking:', error);
    res.status(500).json({ error: 'Server error cancelling booking' });
  }
});

// ============================================
// USER RIDES ENDPOINTS
// ============================================

/**
 * GET /api/my-rides
 * Get rides offered by the current user (protected)
 */
app.get('/api/my-rides', authenticateToken, async (req, res) => {
  try {
    const [rides] = await pool.query(
      'SELECT * FROM rides WHERE userId = ? ORDER BY createdAt DESC',
      [req.user.id]
    );
    
    // Get bookings for each ride
    const userRides = await Promise.all(rides.map(async (rideRow) => {
      const ride = parseRide(rideRow);
      const [bookings] = await pool.query(
        'SELECT * FROM bookings WHERE rideId = ? AND status = ?',
        [ride.id, 'confirmed']
      );
      
      return {
        ...ride,
        bookings: bookings
      };
    }));
    
    res.json(userRides);
  } catch (error) {
    console.error('Error getting my rides:', error);
    res.status(500).json({ error: 'Server error getting my rides' });
  }
});

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Calculate distance between two coordinates (Haversine formula)
 * Returns distance in kilometers
 */
function getDistanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

// ============================================
// FALLBACK ROUTE
// ============================================

// Serve index.html for SPA routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ============================================
// START SERVER
// ============================================

// Initialize database and start server with graceful error handling
initializeDatabase()
  .then(() => {
    // Listen on 0.0.0.0 to accept connections from Railway's network
    // Railway requires binding to 0.0.0.0, not localhost
    const host = process.env.NODE_ENV === 'production' ? '0.0.0.0' : 'localhost';
    
    app.listen(port, host, () => {
      console.log('='.repeat(50));
      console.log(`Server running on ${host}:${port}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log('='.repeat(50));
      if (process.env.NODE_ENV !== 'production') {
        console.log('Frontend: http://localhost:' + port);
      }
      console.log('API Routes:');
      console.log('  Auth: /auth/signup, /auth/login, /auth/logout');
      console.log('  Rides: /rides/create, /api/rides, /api/rides/search');
      console.log('  Bookings: /api/bookings, /api/bookings/:id/cancel');
      console.log('  My Rides: GET /api/my-rides');
      console.log('Database: MySQL');
      console.log('Database Host: ' + (process.env.DB_HOST || 'not set'));
    });
  })
  .catch((error) => {
    console.error('='.repeat(50));
    console.error('FATAL: Failed to start server');
    console.error('='.repeat(50));
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
    console.error('');
    console.error('Please check:');
    console.error('  1. Database environment variables are set (DB_HOST, DB_USER, DB_PASSWORD, DB_NAME)');
    console.error('  2. Database server is accessible from this host');
    console.error('  3. Database credentials are correct');
    console.error('='.repeat(50));
    // Exit with error code for Railway to detect deployment failure
    process.exit(1);
  });
