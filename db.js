const mysql = require('mysql2/promise');
require('dotenv').config();

// Create MySQL connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'carpool_db',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Initialize database and create tables if they don't exist
async function initializeDatabase() {
  try {
    // Create database if it doesn't exist
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306
    });

    await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME || 'carpool_db'}`);
    await connection.end();

    // Create tables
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

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}

module.exports = {
  pool,
  initializeDatabase
};

