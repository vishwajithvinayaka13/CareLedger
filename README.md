# CareLedger — Hospital Patient & Appointment Analytics

A full-stack DBMS university viva project powered by **MongoDB Atlas**, **Node.js + Express (native `mongodb` driver, no ORM)**, and **React + Vite + Tailwind CSS + Recharts**.

## Live Deployment
- **Frontend (Vercel)**: https://careledger-one.vercel.app/
- **Backend API (Render)**: https://careledger-tu26.onrender.com

## Project Structure
- `/database`
  - `seed_mongo.js` — Seeds MongoDB Atlas with 8 departments, 28 doctors, 20 rooms, 20 treatments, 350 patients, 1,750 appointments across 15 months, diagnoses, prescriptions, appointment treatments, billing, and indexes.
  - `schema.sql`, `views.sql`, `queries.sql` — Relational 3NF/BCNF reference scripts for DBMS viva comparison.
- `/server` — Express REST API (`mongodb` native driver + aggregation pipelines).
- `/client` — React + Tailwind CSS + Recharts frontend (`Overview`, `Patients`, `Appointments`, `Doctors`, `Insights`, `SQL Lab`, `Design`).

## Setup & Run (MongoDB Atlas)

1. **Configure `.env`**
   Edit `.env` in the project root and paste your MongoDB Atlas `MONGODB_URI`:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/careledger_db?retryWrites=true&w=majority&appName=CareLedger
   DB_NAME=careledger_db
   PORT=5000
   ```

2. **Seed MongoDB Atlas**
   ```bash
   npm run seed:mongo
   ```

3. **Start Backend & Frontend**
   In two terminals:
   ```bash
   npm run dev:server
   npm run dev:client
   ```
   - Backend API: `http://localhost:5000`
   - Frontend UI: `http://localhost:5173`
