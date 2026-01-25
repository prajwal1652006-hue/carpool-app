# Backend Integration for Need a Ride & Offer a Ride

## Overview
The backend has been fully integrated with both "Need a Ride" and "Offer a Ride" functionality. Users can now create rides, search for rides, and join available rides.

## Backend API Endpoints

### 1. Get Rides (with Search Filters)
**Endpoint:** `GET /api/rides`

**Query Parameters:**
- `start` (optional): Filter by start location (case-insensitive partial match)
- `end` (optional): Filter by end location (case-insensitive partial match)
- `date` (optional): Filter by date (YYYY-MM-DD format)

**Response:**
```json
[
  {
    "id": "1234567890",
    "userId": "user123",
    "driverName": "John Doe",
    "name": "John Doe",
    "phone": "+1234567890",
    "start": "Location A",
    "end": "Location B",
    "seatsLeft": 2,
    "totalSeats": 4,
    "pricePerSeat": 50,
    "time": "2024-01-15T10:00",
    "car": "Black Sedan",
    "startLat": 12.9716,
    "startLng": 77.5946,
    "endLat": 12.9352,
    "endLng": 77.6245,
    "createdAt": "2024-01-10T12:00:00.000Z",
    "passengers": []
  }
]
```

### 2. Create a Ride
**Endpoint:** `POST /api/rides`

**Headers:**
- `Content-Type: application/json`
- `x-user-id` (optional): User ID if logged in
- `x-user-name` (optional): User name if logged in

**Request Body:**
```json
{
  "name": "Driver Name",
  "phone": "+1234567890",
  "start": "Start Location",
  "end": "End Location",
  "seatsLeft": 3,
  "pricePerSeat": 50,
  "time": "2024-01-15T10:00",
  "car": "Car Description",
  "startLat": 12.9716,
  "startLng": 77.5946,
  "endLat": 12.9352,
  "endLng": 77.6245
}
```

**Response:**
```json
{
  "success": true,
  "ride": { /* ride object */ }
}
```

**Validation:**
- Start and end locations are required
- At least 1 seat must be available
- Coordinates are optional but recommended

### 3. Get Specific Ride
**Endpoint:** `GET /api/rides/:id`

**Response:**
```json
{
  "id": "1234567890",
  /* ... ride object ... */
}
```

### 4. Join a Ride
**Endpoint:** `POST /api/rides/:id/join`

**Headers:**
- `Content-Type: application/json`
- `x-user-id` (optional): User ID if logged in
- `x-user-name` (optional): User name if logged in

**Request Body:**
```json
{
  "passengerName": "Passenger Name",
  "passengerPhone": "+1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "seatsLeft": 2,
  "ride": { /* updated ride object */ }
}
```

**Errors:**
- 404: Ride not found
- 400: No seats left

## Frontend Integration

### Offer a Ride (`offer.html`)
- ✅ Form submission integrated with backend
- ✅ User authentication: Automatically includes logged-in user info
- ✅ Map coordinates: Captures start/end coordinates from map markers
- ✅ Validation: Ensures locations are selected on map
- ✅ Error handling: Displays user-friendly error messages
- ✅ Success feedback: Redirects to homepage after successful creation

**Features:**
- Stores ride coordinates (lat/lng) for better map display
- Links rides to user accounts when logged in
- Validates required fields before submission

### Need a Ride (`need.html`)
- ✅ Search functionality integrated with backend
- ✅ Real-time search: Filters rides by source and destination
- ✅ Map display: Shows available rides on map with markers
- ✅ Ride cards: Displays ride details in formatted cards
- ✅ Join functionality: Allows users to join available rides
- ✅ User authentication: Includes user info when joining rides
- ✅ Error handling: Shows appropriate messages for no results or errors

**Features:**
- Inline search results display
- Map markers for each available ride
- Click markers to see ride details
- Join button disabled when ride is full
- Auto-refreshes results after joining a ride

### Search Page (`search.html`)
- ✅ Enhanced to use new search endpoint with query parameters
- ✅ Better ride display with formatted dates and prices
- ✅ User authentication for joining rides
- ✅ Improved map markers with stored coordinates

## Data Structure

### Ride Object
```javascript
{
  id: String,              // Unique ride ID
  userId: String | null,   // User ID if created by logged-in user
  driverName: String,      // Driver's name
  name: String,            // Driver's name (legacy)
  phone: String,           // Driver's phone
  start: String,           // Start location address
  end: String,             // End location address
  seatsLeft: Number,       // Available seats
  totalSeats: Number,      // Total seats
  pricePerSeat: Number,    // Price per seat (0 = free)
  time: String,            // ISO datetime string
  car: String,            // Car description
  startLat: Number | null, // Start latitude
  startLng: Number | null, // Start longitude
  endLat: Number | null,   // End latitude
  endLng: Number | null,   // End longitude
  createdAt: String,       // ISO timestamp
  passengers: Array        // Array of passenger objects
}
```

### Passenger Object
```javascript
{
  userId: String | null,    // User ID if logged in
  name: String,            // Passenger name
  phone: String,          // Passenger phone
  joinedAt: String         // ISO timestamp
}
```

## User Authentication Integration

When users are logged in:
- **Creating rides**: Automatically links ride to user account via `userId`
- **Joining rides**: Tracks which user joined via `passengers` array
- **Headers**: User info sent via `x-user-id` and `x-user-name` headers

When users are not logged in:
- Rides can still be created and joined
- User info stored as "Anonymous" or "Guest"
- All functionality remains available

## Search & Filter Features

1. **Location-based search**: Partial match on start/end locations
2. **Case-insensitive**: Works regardless of capitalization
3. **Date filtering**: Filter rides by specific date
4. **Sorting**: Results sorted by time (most recent first)

## Error Handling

All endpoints include proper error handling:
- **400 Bad Request**: Validation errors (missing fields, invalid data)
- **404 Not Found**: Ride not found
- **Network errors**: Frontend displays user-friendly messages

## Testing

To test the integration:

1. **Create a ride:**
   - Go to `offer.html`
   - Fill in the form
   - Select locations on map
   - Click "Publish Ride"
   - Should redirect to homepage on success

2. **Search for rides:**
   - Go to `need.html`
   - Enter source and destination
   - Click "Find Ride"
   - Should display matching rides with map markers

3. **Join a ride:**
   - From search results, click "Join" button
   - Should update seat count and show success message

## Notes

- All rides are stored in `rides.json` file
- Coordinates are optional but improve map functionality
- User authentication is optional - app works for guests too
- Search is case-insensitive and uses partial matching
- Map integration uses Leaflet with OpenStreetMap tiles

