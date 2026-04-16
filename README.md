# CampusRide

CampusRide is a full-stack campus ride-sharing app built for IISER Bhopal. It works like a campus-only Uber experience where students can book rides between campus locations, drivers can accept and manage rides in real time, and payments can be made directly through UPI or a driver's uploaded payment QR.

## Features

- Student, driver, and admin role-based login with JWT authentication.
- Password hashing with bcrypt on the backend.
- Campus ride booking with pickup and drop selection from an IISER Bhopal campus layout map.
- Manual location entry with autocomplete-style suggestions.
- Real-time ride updates using Socket.io.
- Nearest-driver matching using Haversine distance and a priority queue.
- Fare preview using base fare plus distance-based pricing.
- Driver online/offline dashboard with incoming ride requests.
- Driver earnings dashboard with today's earnings and total rides.
- Driver payment setup with UPI ID and uploaded QR image.
- Student payment card showing driver name, vehicle number, rating, UPI ID, QR fallback, and direct UPI payment button.
- Ride history, cancellation, status progress, rating support, and admin statistics dashboard.
- Expo web/mobile support with a responsive green campus-themed UI.

## Tech Stack

- Frontend: React Native, Expo, Expo Router, TypeScript
- Backend: Node.js, Express.js
- Database: MongoDB with Mongoose
- Real-time: Socket.io
- Authentication: JWT and bcrypt
- Uploads: Multer for driver payment QR images
- Maps: IISER Bhopal campus layout image with interactive location pins, plus native map wrapper support
- Location: Expo Location

## Project Structure

```text
backend/
  app.js
  server.js
  config/
  controllers/
  middleware/
  models/
  routes/
  services/
  sockets/
  uploads/
  utils/

frontend/
  student-app/
    app/
    assets/
    components/
    constants/
    context/
    services/
```

## Environment Variables

Do not commit real `.env` files to GitHub. This repository includes `.env.example` files as templates.

Backend variables in `backend/.env`:

```env
MONGO_URI=mongodb://127.0.0.1:27017/campusride
JWT_SECRET=replace_with_a_secure_secret
PORT=5000
GOOGLE_MAPS_API_KEY=optional_for_native_maps
```

Frontend variables in `frontend/student-app/.env`:

```env
EXPO_PUBLIC_API_URL=http://localhost:5000/api
EXPO_PUBLIC_SOCKET_URL=http://localhost:5000
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=optional_for_native_maps
```

When running on a phone, replace `localhost` with your computer's local network IP address, for example:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.10:5000/api
EXPO_PUBLIC_SOCKET_URL=http://192.168.1.10:5000
```

## Backend Setup

```bash
cd backend
npm install
copy .env.example .env
npm run dev
```

If `npm run dev` is not configured in your local setup, use:

```bash
npm start
```

The backend should run on:

```text
http://localhost:5000
```

## Frontend Setup

```bash
cd frontend/student-app
npm install --legacy-peer-deps
copy .env.example .env
npx expo start -c
```

For web:

```bash
npx expo start --web -c
```

For phone testing, install Expo Go on your phone, keep your phone and laptop on the same Wi-Fi network, set the frontend API URLs to your laptop IP address, then scan the Expo QR code.

## Main API Routes

- `POST /api/users/signup` creates a user and returns a JWT.
- `POST /api/users/login` logs in a user and returns a JWT.
- `POST /api/rides` creates a ride request.
- `GET /api/rides/history/me` returns the logged-in student's ride history.
- `GET /api/rides/:id` returns one ride with driver details.
- `PUT /api/rides/cancel/:rideId` cancels a ride.
- `POST /api/drivers/status` toggles driver online/offline status.
- `POST /api/drivers/location` updates driver GPS coordinates.
- `PUT /api/drivers/payment-details` saves driver UPI/payment details.
- `POST /api/drivers/qr-code/upload` uploads a driver's payment QR image.

## Socket Events

- `joinStudent(userId)` joins the private student room.
- `joinDriver(userId)` joins the private driver room and online drivers room.
- `newRide(rideData)` sends ride requests to online drivers.
- `acceptRide({ rideId, driverId })` accepts a ride and notifies the student.
- `updateRideStatus({ rideId, status })` updates ride status.
- `updateLocation({ driverId, rideId, lat, lng })` streams driver location.
- `driverLocation({ lat, lng })` forwards driver location to the matched student.
- `rideTaken({ rideId })` clears the ride from other drivers.
- `goOffline(userId)` removes driver from online drivers.

## Uploading This Project To GitHub

1. Create a new empty repository on GitHub.
2. Open a terminal in the project root: `C:\Users\hp\Documents\New project`.
3. Check what will be uploaded:

```bash
git status
```

4. Add only the CampusRide project files:

```bash
git add .gitignore README.md backend frontend
```

5. Commit the project:

```bash
git commit -m "Initial CampusRide full-stack app"
```

6. Rename the branch to `main`:

```bash
git branch -M main
```

7. Connect your GitHub repository:

```bash
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY_NAME.git
```

8. Push to GitHub:

```bash
git push -u origin main
```

If the remote already exists, update it with:

```bash
git remote set-url origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY_NAME.git
```

## Important Notes

- Real `.env` files are ignored and should stay private.
- Uploaded QR images are ignored except for `backend/uploads/qr/.gitkeep`.
- Do not upload `node_modules`; dependencies are restored with `npm install`.
- If the extra `ai-summarizer/` folder in the parent directory is unrelated, do not add it to this repository.
