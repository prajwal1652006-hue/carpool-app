# Carpool App

A full-stack carpool application built with Node.js, Express, MySQL, and vanilla JavaScript.

## Features

- User authentication (signup/login with JWT)
- Create and search for rides
- Book seats on available rides
- Manage your rides and bookings
- Real-time ride search with location-based filtering

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MySQL
- **Authentication**: JWT (JSON Web Tokens)
- **Frontend**: Vanilla JavaScript, HTML, CSS

## Prerequisites

- Node.js (v14 or higher)
- MySQL Server (v5.7 or higher)
- npm or yarn

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd carpool-app
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Database

Create a `.env` file in the `carpool-app` directory:

```env
# MySQL Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=carpool_db
DB_PORT=3306

# JWT Secret
JWT_SECRET=

# Server Port
PORT=3124
```

**Important**: Replace `your_mysql_password_here` with your actual MySQL root password.

### 4. Start MySQL Server

Make sure MySQL is running on your system.

### 5. Run the Application

```bash
npm start
```

The server will:
- Automatically create the database `carpool_db` if it doesn't exist
- Create all necessary tables (users, rides, bookings)
- Start the server on `http://localhost:3124`

### 6. Access the Application

Open your browser and navigate to:
```
http://localhost:3124
```

## API Endpoints

### Authentication
- `POST /auth/signup` - Register a new user
- `POST /auth/login` - Login user
- `POST /auth/logout` - Logout user
- `GET /auth/me` - Get current user profile

### Rides
- `GET /api/rides` - Get all active rides
- `GET /api/rides/search` - Search rides by location
- `GET /api/rides/:id` - Get a specific ride
- `POST /rides/create` - Create a new ride (requires auth)
- `POST /api/rides/:id/join` - Book a seat on a ride
- `POST /api/rides/:id/cancel` - Cancel a ride (driver only)

### Bookings
- `GET /api/bookings` - Get user's bookings (requires auth)
- `GET /api/bookings/:id` - Get a specific booking
- `POST /api/bookings/:id/cancel` - Cancel a booking

### My Rides
- `GET /api/my-rides` - Get rides offered by current user (requires auth)

## Development

For development with auto-reload:

```bash
npm run dev
```

## Project Structure

```
carpool-app/
â”œâ”€â”€ server.js          # Express server and API routes
â”œâ”€â”€ db.js              # MySQL database connection and initialization
â”œâ”€â”€ package.json       # Dependencies and scripts
â”œâ”€â”€ public/            # Frontend files
â”‚   â”œâ”€â”€ index.html     # Main page
â”‚   â”œâ”€â”€ login.html     # Login page
â”‚   â”œâ”€â”€ signup.html    # Signup page
â”‚   â”œâ”€â”€ search.html    # Search rides page
â”‚   â”œâ”€â”€ offer.html     # Offer ride page
â”‚   â”œâ”€â”€ my-rides.html  # My rides page
â”‚   â”œâ”€â”€ my-bookings.html # My bookings page
â”‚   â””â”€â”€ app-client.js  # Frontend JavaScript
â””â”€â”€ README.md          # This file
```

## License

ISC

## Local setup notes

For a local MySQL run, copy `.env.example` to `.env`, then fill in the database account, database name, port, server port, and a long random `JWT_SECRET`. Keep `.env` out of Git. In development, the server creates the configured database and tables at startup when the MySQL account has permission. In production, provision the database first and set the environment variables in the host's secret/configuration settings.
