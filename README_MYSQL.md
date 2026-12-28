# MySQL Database Setup

This application now uses MySQL as the backend database instead of JSON files.

## Database Configuration

Create a `.env` file in the `carpool-app` directory with the following content:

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

## Important: Where to Put Your MySQL Password

**Replace `your_mysql_password_here` in the `.env` file with your actual MySQL root password.**

Example:
```env
DB_PASSWORD=
```

## Database Setup

The database and tables will be created automatically when you start the server for the first time. The application will:

1. Create the database `carpool_db` (if it doesn't exist)
2. Create the following tables:
   - `users` - User accounts
   - `rides` - Ride offers
   - `bookings` - Ride bookings

## Starting the Application

1. Make sure MySQL is running on your system
2. Create the `.env` file with your MySQL password (see above)
3. Run: `npm start`

The server will automatically initialize the database on startup.


## Safer local configuration

From this folder, run `npm install`, copy `.env.example` to `.env`, and set each variable locally. Do not commit `.env`; use the deployment platform's environment-variable settings for hosted runs.
