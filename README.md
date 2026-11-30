# Campus Connect

Smart College Management and Student Collaboration Platform built with the MERN stack (`MongoDB`, `Express.js`, `React`, `Node.js`) and `Socket.io`.

## Live Demo

- **Live App:** https://campus-connect-6t6z.onrender.com/

*(Hosted on Render's free tier — if the app has been idle, the first load may take ~30–50 seconds to wake up.)*

### Demo Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@cc.edu` | `pass123` |
| Faculty | `faculty@cc.edu` | `pass123` |
| Student | `asha@cc.edu` | `pass123` |
| Student | `rohan@cc.edu` | `pass123` |
| Student | `priya@cc.edu` | `pass123` |

## Features

- **Authentication & Role-Based Access:** Student self-registration, `bcrypt` password hashing, and 7-day JWT auth for `student`, `faculty`, and `admin` roles.
- **Notice Board:** View notices newest-first; faculty and admins can post and delete notices.
- **Events:** Browse upcoming events and toggle registration (`Register` / `Cancel registration`); staff can create and delete events.
- **Weekly Timetable:** Class slots grouped by day (`Mon`–`Sat`) and sorted by time.
- **File & Note Sharing:** Upload notes up to 10 MB via Multer and download shared files.
- **Study Groups & Live Chat:** Create and join study groups with instant updates powered by `Socket.io`.
- **Attendance & Analytics:**
  - Faculty/admin mark student attendance by subject and date (upserted with a unique index to prevent duplicates).
  - Students view subject-wise attendance percentages with a red warning below 75%.
  - Admins mark teacher attendance, manage user accounts, and view institution-wide analytics.

## Project Structure

```text
campus-connect/
├── server/
│   ├── server.js       # Express, Socket.io & MongoDB setup
│   ├── models.js       # Mongoose schemas & indexes
│   ├── auth.js         # JWT signing & role middleware
│   ├── routes.js       # Auth, notices, groups, student attendance & stats
│   ├── routes2.js      # Reports, analytics, users, events, timetable, files
│   ├── seed.js         # Demo accounts and initial notice
│   └── .env.example    # Environment variable template
└── client/
    ├── vite.config.js  # Vite dev server and API/Socket.io proxy
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── More.jsx
        ├── api.js
        └── styles.css
```

## Setup & Running Locally

### Prerequisites
- Node.js 18+ (LTS)
- MongoDB Community Server (local) or MongoDB Atlas

### 1. Start the Backend (`server/`)
```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```
The API runs on `http://localhost:5000`.

### 2. Start the Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173` in your browser and log in with any of the demo accounts listed above (or sign up as a new student).
