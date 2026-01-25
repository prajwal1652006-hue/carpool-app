const mysql = require('mysql2/promise');
// Load dotenv only in development (Railway uses environment variables directly)
if (process.env.NODE_ENV !== 'production') {
  require('dotenv').config();
}

// Validate required environment variables for production
function validateDatabaseConfig() {
  const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    console.error('Missing required database environment variables:', missing.join(', '));
    console.error('Please set DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME');
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

// Validate config before creating pool (only in production)
if (process.env.NODE_ENV === 'production') {
  validateDatabaseConfig();
}

// Get database config with fallbacks for development only
// Production (Railway): Must use environment variables (validated above)
// Development: Allow localhost fallbacks for local testing
const isProduction = process.env.NODE_ENV === 'production';
const dbConfig = {
  host: process.env.DB_HOST || (isProduction ? null : 'localhost'),
  user: process.env.DB_USER || (isProduction ? null : 'root'),
  password: process.env.DB_PASSWORD || (isProduction ? null : ''),
  database: process.env.DB_NAME || (isProduction ? null : 'carpool_db'),
  port: parseInt(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Add connection timeout and retry settings for Railway
  connectTimeout: 60000,
  acquireTimeout: 60000,
  timeout: 60000
};

// Create MySQL connection pool using environment variables
const pool = mysql.createPool(dbConfig);

// Test database connection
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    console.log('Database connection test successful');
    return true;
  } catch (error) {
    console.error('Database connection test failed:', error.message);
    throw error;
  }
}

// Initialize database and create tables if they don't exist
async function initializeDatabase() {
  try {
    // Test connection first
    await testConnection();

    // In production (Railway), database usually already exists
    // Only create database if not in production
    if (process.env.NODE_ENV !== 'production') {
      try {
        const dbName = process.env.DB_NAME || 'carpool_db';
        const connection = await mysql.createConnection({
          host: process.env.DB_HOST || 'localhost',
          user: process.env.DB_USER || 'root',
          password: process.env.DB_PASSWORD || '',
          port: parseInt(process.env.DB_PORT) || 3306
        });

        await connection.query(`CREATE DATABASE IF NOT EXISTS ${dbName}`);
        await connection.end();
        console.log(`Database ${dbName} ready`);
      } catch (dbError) {
        // Database might already exist, continue to table creation
        console.log('Database creation skipped (may already exist)');
      }
    }

    // Create tables (these will work whether DB was just created or already existed)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        phone VARCHAR(50),
        password VARCHAR(255) NOT NULL,
        createdAt DATETIME NOT NULL,
        updatedAt DATETIME NOT NULL,
        INDEX idx_email (email)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS rides (
        id VARCHAR(255) PRIMARY KEY,
        userId VARCHAR(255) NOT NULL,
        driverName VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        start TEXT NOT NULL,
        end TEXT NOT NULL,
        startLat DECIMAL(10, 7),
        startLng DECIMAL(10, 7),
        endLat DECIMAL(10, 7),
        endLng DECIMAL(10, 7),
        routeGeometry JSON,
        routeDistance DECIMAL(10, 2),
        routeDuration DECIMAL(10, 2),
        seatsLeft INT NOT NULL,
        totalSeats INT NOT NULL,
        pricePerSeat DECIMAL(10, 2) DEFAULT 0,
        time DATETIME,
        car VARCHAR(255),
        status VARCHAR(50) DEFAULT 'active',
        passengers JSON,
        createdAt DATETIME NOT NULL,
        updatedAt DATETIME NOT NULL,
        cancelledAt DATETIME,
        INDEX idx_userId (userId),
        INDEX idx_status (status),
        INDEX idx_time (time)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id VARCHAR(255) PRIMARY KEY,
        rideId VARCHAR(255) NOT NULL,
        passengerId VARCHAR(255),
        passengerName VARCHAR(255) NOT NULL,
        passengerPhone VARCHAR(50),
        driverName VARCHAR(255) NOT NULL,
        driverPhone VARCHAR(50),
        start TEXT NOT NULL,
        end TEXT NOT NULL,
        time DATETIME,
        pricePerSeat DECIMAL(10, 2) DEFAULT 0,
        status VARCHAR(50) DEFAULT 'confirmed',
        createdAt DATETIME NOT NULL,
        updatedAt DATETIME NOT NULL,
        cancelledAt DATETIME,
        INDEX idx_rideId (rideId),
        INDEX idx_passengerId (passengerId),
        INDEX idx_status (status)
      )
    `);

    console.log('Database initialized successfully - all tables ready');
  } catch (error) {
    console.error('Error initializing database:', error.message);
    console.error('Stack trace:', error.stack);
    // Re-throw with more context for Railway logs
    throw new Error(`Database initialization failed: ${error.message}`);
  }
}

module.exports = {
  pool,
  initializeDatabase
};

