# Campus Connect — Smart College Management and Student Collaboration Platform

A full-stack MERN web application built to replace disconnected college tools (physical notice boards, paper attendance registers, printed timetables, and scattered chat groups) with one role-based portal for students, faculty, and administrators.

Developed as a B.Tech (Information Technology) project at Guru Tegh Bahadur Institute of Technology.

## Live Demo

* **Website:** https://campus-connect-6t6z.onrender.com/

### Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@cc.edu` | `pass123` |
| Faculty | `faculty@cc.edu` | `pass123` |
| Student | `asha@cc.edu` | `pass123` |
| Student | `rohan@cc.edu` | `pass123` |
| Student | `priya@cc.edu` | `pass123` |

---

## Screenshots

### Login & Student Registration
![Login Page](screenshots/login.png)

### Notice Board
![Notice Board](screenshots/notices.png)

### Study Groups & Real-Time Chat
![Study Groups](screenshots/groups.png)

### Student Attendance View (75% Threshold Warning)
![Student Attendance](screenshots/student-attendance.png)

### Admin Analytics Dashboard
![Admin Analytics](screenshots/analytics.png)

---

## Key Features by Role

* **Student**
  * Self-register or log in with JWT authentication (`bcrypt`-hashed passwords).
  * Read notices, register/cancel registration for events, and view the weekly timetable grouped by day.
  * Upload and download study notes/files (up to 10 MB).
  * Create/join study groups and chat in real time over `Socket.io` without page reloads.
  * Track subject-wise attendance percentage with an automatic warning when attendance drops below **75%**.
* **Faculty**
  * All student features plus posting/deleting notices, creating events, and adding/removing timetable slots.
  * Mark student attendance by subject and date (guarded by a unique compound index so re-saving updates records without duplicates).
  * View overall student attendance summary reports and own faculty attendance percentage.
* **Admin**
  * All faculty features plus marking teacher attendance by date.
  * Create and delete user accounts (`student`, `faculty`, `admin`), with self-deletion protection.
  * View overview counts and analytics (attendance by subject, teacher attendance, and students below 75%).

---

## Tech Stack

* **Frontend:** React 18, Vite, Socket.io Client, CSS
* **Backend:** Node.js, Express.js, Socket.io, Multer, JSON Web Token (`jsonwebtoken`), `bcryptjs`
* **Database:** MongoDB with Mongoose ODM

---

## Project Structure

```text
campus-connect/
├── screenshots/
├── server/
│   ├── server.js       # Express, Socket.io & MongoDB setup (serves client/dist in production)
│   ├── models.js       # Mongoose schemas & unique indexes
│   ├── auth.js         # JWT signing & role-based middleware
│   ├── routes.js       # Auth, notices, study groups, student attendance & stats
│   ├── routes2.js      # Attendance reports, analytics, users, events, timetable & file uploads
│   ├── seed.js         # Demo user & initial notice seed script
│   └── .env.example    # Environment variable template
├── client/
│   ├── vite.config.js  # Vite dev server and proxy to /api, /uploads, /socket.io
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── More.jsx
│       ├── api.js
│       └── styles.css
├── package.json
└── render.yaml
```

---

## Running Locally

### Prerequisites
* Node.js 18+ (LTS)
* MongoDB Community Server (local) or MongoDB Atlas

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```
The API server starts on `http://localhost:5000`.

### 2. Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Author

**Moksh Jain**  
B.Tech Information Technology — Guru Tegh Bahadur Institute of Technology  
Email: `jainmoksh232005@gmail.com`
