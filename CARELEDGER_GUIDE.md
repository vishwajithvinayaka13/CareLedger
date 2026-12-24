# CareLedger — Complete Beginner-to-Professor Guide

> **Purpose:** Learn the entire CareLedger project from zero—starting in plain, everyday English and gradually building up to the exact technical depth needed to answer tough DBMS viva questions from professors.
>
> **Live App:** https://careledger-one.vercel.app/ · **API:** https://careledger-tu26.onrender.com · **Database:** MongoDB Atlas (`careledger_db`)

---

# LEVEL 1: Beginner (Plain English & Everyday Analogies)

## 1.1 What Is CareLedger?
Imagine running a real hospital with **28 doctors**, **8 departments**, **120 patients**, and **hundreds of appointments**. If you tried to track everything in notebooks or separate Excel sheets, you would quickly lose track of:
- Which patient visited which doctor and what medicine was given.
- Whether a doctor is already booked at `10:00 AM` tomorrow.
- How much money the hospital actually made this month.

**CareLedger** is a website that solves this. It has **three parts** working together like a restaurant:

| Restaurant Analogy | In CareLedger | Where It Lives |
|---|---|---|
| **Menu & Dining Table** (what the user sees and clicks) | **Frontend** — React + Tailwind + Recharts | `/client` → hosted on **Vercel** |
| **Waiter & Kitchen Rules** (checks orders, enforces rules) | **Backend** — Node.js + Express API | `/server` → hosted on **Render** |
| **Pantry & Ledger Book** (stores all ingredients and records safely) | **Database** — MongoDB Atlas (`careledger_db`) | Cloud → **MongoDB Atlas** |

When you click a button on the website, the **Frontend** asks the **Backend** for data. The **Backend** checks the rules, reads or saves data in the **Database**, and sends the answer back to the **Frontend** to display nicely.

---

## 1.2 What Can Our Web Application Do? (All Features Simply Explained)

1. **Login & Create Account (`Login.jsx`)**
   - Just like logging into Gmail or Instagram, staff sign in with an email and password.
   - Passwords are scrambled (hashed) so nobody can read them—even if they peek at the database.
   - **Role-based view:**
     - **Admin** (`admin@careledger.in` / `admin123`) sees all **7 pages** (including technical pages `SQL Lab` and `Design`).
     - **Receptionist / Staff / Doctor** (`reception@careledger.in` / `staff123`) only see the **5 everyday hospital pages** (`Overview`, `Patients`, `Appointments`, `Doctors`, `Insights`).

2. **Overview Dashboard (`Overview.jsx`)**
   - The home screen gives a quick greeting (`Welcome back, <First Name>`) and quick buttons to **Book Appointment** or **View Patients**.
   - Shows **4 key numbers**: Total Revenue, Patients, Appointments, and No-Show Rate (with smooth count-up animation).
   - Shows **Monthly Appointments** chart, **By Department** bar chart, and **Status Breakdown** bars (`Completed`, `Scheduled`, `Cancelled`, `No-Show`).

3. **Patients & Full History (`Patients.jsx`)**
   - A searchable directory of patients. You can type a name, phone number, city, or ID (`MRN`) and filter by gender or blood group.
   - Clicking any patient opens a **side drawer** showing their entire medical story in one place: past visits, doctors, room numbers, diagnoses, prescribed medicines, procedures, and bills.

4. **Appointments Booking, Auto-Billing & Conflict Protection (`Appointments.jsx`)**
   - Filter visits by status (`All`, `Scheduled`, `Completed`, `Cancelled`, `No-Show`) or search.
   - **Book Appointment** supports **two modes**:
     - **New Patient:** Type your own name directly (plus optional phone, gender, city). CareLedger registers you automatically!
     - **Existing Patient:** Pick someone who already has a profile.
   - **Double-Booking Shield:** If you try to book the same doctor at a time that overlaps another active appointment, the backend blocks it and shows a red alert.
   - **Complete Button (Auto-Bill):** Clicking `Complete` automatically creates a bill (`doctor fee + procedure costs + 5% tax`).
   - **Cancel Button (Soft Cancel):** Marks the visit `Cancelled` instead of erasing it, so the hospital keeps its history and frees the time slot.

5. **Doctors & Workload (`Doctors.jsx`)**
   - Filter doctors by department.
   - Shows hospital averages (average visits per doctor, completion rate, revenue) and a chart of the top 12 busiest specialists.

6. **Insights (`Insights.jsx`)**
   - **9 live reports** calculated straight from the database:
     1. Peak Consultation Hours
     2. 3-Month Moving Average of Appointments
     3. Month-over-Month Revenue Growth
     4. Department Revenue & Cumulative Share
     5. Top 10 Diagnoses & Average Cost
     6. No-Show Rate by Department & Age Group
     7. Above-Average Performing Doctors
     8. High-Frequency Repeat Patients (6+ visits)
     9. Top Prescribed Medications

7. **SQL Lab — Admin Only (`SqlLab.jsx`)**
   - Built specifically for your **DBMS viva**. Every report has a **Show SQL** toggle displaying the exact database query, the DBMS concept badge, and a preview table of live rows.

8. **Design — Admin Only (`Design.jsx`)**
   - Shows a visual **ER Diagram** (how tables/collections connect to each other) and a step-by-step explanation of **Normalization** (`UNF → 1NF → 2NF → 3NF / BCNF`).

---

# LEVEL 2: Intermediate (How Our Code & Database Actually Work)

## 2.1 Repository Map
```text
dbms hospital management/
├── .env                     # Secret MongoDB Atlas URI (NEVER pushed to GitHub)
├── .env.example             # Safe template showing required env variable names
├── .gitignore               # Blocks .env, node_modules/, and client/dist/
├── package.json             # Root scripts: seed:mongo, dev:server, dev:client, build
├── database/
│   ├── seed_mongo.js        # LIVE MongoDB Atlas seeder + index builder
│   ├── schema.sql           # Reference MySQL 8+ 3NF/BCNF schema (for viva comparison)
│   ├── views.sql            # Reference SQL views, stored procedure & triggers
│   ├── queries.sql          # Reference SQL analytical queries
│   ├── generate_seed.js     # Generator for reference seed.sql
│   └── seed.sql             # Reference SQL dataset
├── server/
│   ├── index.js             # Express app startup, CORS, JSON parser, route mounting
│   ├── db.js                # Singleton MongoClient, URI validation, getNextSequence()
│   ├── utils/auth.js        # scrypt password hashing, timingSafeEqual, random token
│   └── routes/
│       ├── auth.js          # /api/auth/{register,login,me,logout}
│       ├── overview.js      # /api/overview
│       ├── patients.js      # /api/patients & /api/patients/:id/history
│       ├── appointments.js  # /api/appointments & /api/appointments/:id/status
│       ├── doctors.js       # /api/doctors
│       └── insights.js      # /api/insights & /api/insights/:id
└── client/
    ├── vite.config.js       # Proxies /api -> localhost:5000 during local dev
    └── src/
        ├── api.js           # Fetch wrapper (handles VITE_API_URL & Bearer token)
        ├── App.jsx          # Session check, role-based tabs, header, footer
        ├── components/CountUp.jsx
        └── pages/           # Login, Overview, Patients, Appointments, Doctors, Insights, SqlLab, Design
```

---

## 2.2 All 13 Collections in MongoDB Atlas (`careledger_db`)

Live counts currently seeded by `database/seed_mongo.js`:

| # | Collection | Count | Role in System | Important Keys |
|---|---:|---:|---|---|
| 1 | `departments` | 8 | Master list of hospital units (Cardiology, Ortho, etc.) | `department_id` (UK), `dept_code` (UK) |
| 2 | `doctors` | 28 | Doctor profiles, fees, experience | `doctor_id` (UK), `department_id` (FK-style ref) |
| 3 | `rooms` | 20 | Consultation / OPD / ICU / Procedure / Emergency rooms | `room_id` (UK), `department_id` (ref) |
| 4 | `treatments` | 20 | Procedure catalog & standard prices | `treatment_id` (UK), `department_id` (ref) |
| 5 | `patients` | 120 | Patient demographics & unique MRN | `patient_id` (UK), `mrn` (UK) |
| 6 | `appointments` | 320 | Central booking ledger (~6 months + upcoming 10 days) | `appointment_id` (UK), `patient_id`, `doctor_id`, `room_id` |
| 7 | `diagnoses` | 213 | 1 primary ICD-10 diagnosis per `Completed` visit | `appointment_id` (UK ref) |
| 8 | `prescriptions` | 427 | 1–3 medicines per `Completed` visit | `appointment_id` (indexed ref) |
| 9 | `appointment_treatments` | 189 | **Junction table** resolving M:N (`appointments` ↔ `treatments`) | `(appointment_id, treatment_id)` (compound UK) |
| 10 | `billing` | 213 | 1 invoice per `Completed` visit (NO `patient_id`!) | `appointment_id` (UK ref) |
| 11 | `users` | 2 | Staff/Admin login accounts (`password_hash`, `role`) | `user_id` (UK), `email` (UK) |
| 12 | `sessions` | runtime | Active login tokens (auto-expire after 7 days) | `token` (UK), `expires_at` (TTL index) |
| 13 | `counters` | 4 | Atomic auto-increment sequence tracker | `_id` (`patients`, `appointments`, `billing`, `users`) |

---

## 2.3 Where, How, and Why Every DBMS Concept Is Used

| DBMS Concept | WHERE It Is Used | HOW It Is Implemented | WHY It Matters |
|---|---|---|---|
| **1NF (Atomicity)** | `prescriptions`, `appointment_treatments` | Instead of storing `"ECG, Echo"` in one cell, each medication/procedure is its own document/row. | Makes searching, counting, and pricing accurate without string parsing. |
| **2NF (No Partial Dependency)** | `treatments` vs `appointment_treatments` | `treatment_name` & `standard_cost` live in `treatments`, while `appointment_treatments` stores only `(appointment_id, treatment_id, quantity, unit_price_charged)`. | Avoids repeating procedure names everywhere and prevents update anomalies. |
| **3NF / BCNF (No Transitive Dependency)** | `billing`, `doctors` | `billing` stores **only** `appointment_id` (not `patient_id`), avoiding `bill_id → appointment_id → patient_id`. `doctors` stores `department_id` (not `dept_name`). | Eliminates redundant copies and prevents contradictory data. |
| **Historical Data Snapshot** | `appointment_treatments.unit_price_charged` | Copies the catalog cost at visit time. | Raising a procedure's price tomorrow will **never** corrupt last month's invoices. |
| **Unique Indexes** | `mrn`, `email`, `token`, `dept_code`, `diagnoses.appointment_id`, `billing.appointment_id` | `.createIndex({ field: 1 }, { unique: true })` in `seed_mongo.js`. | Stops duplicate patients, duplicate emails, and double-billed appointments at the DB layer. |
| **Compound Index** | `appointments` `(doctor_id, appointment_date, slot_time)` | Multi-field B-tree index in MongoDB. | Makes double-booking checks fast without scanning every appointment. |
| **TTL Index** | `sessions.expires_at` | `{ expireAfterSeconds: 0 }` | MongoDB automatically deletes expired login tokens after 7 days with zero cron jobs. |
| **Joins (`$lookup` + `$unwind`)** | `patients.js`, `appointments.js`, `doctors.js`, `insights.js`, `overview.js` | `$lookup` joins collections; `$unwind` with `preserveNullAndEmptyArrays: true` acts like a SQL `LEFT JOIN`. | Combines normalized collections back into complete human-readable timelines & reports. |
| **Aggregation & Grouping (`$group`, `$facet`)** | `overview.js`, `appointments.js`, `insights.js` | `$group` summarizes counts/revenue; `$facet` returns total count + paginated rows in **one** DB call. | Heavy calculation happens on the DB server instead of sending thousands of rows to the browser. |
| **Atomic Counter Pattern** | `server/db.js` (`getNextSequence`) | `counters.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' })`. | Guarantees two simultaneous bookings never get the same `appointment_id` or `patient_id`. |
| **Soft Delete** | `PATCH /api/appointments/:id/status` | Sets `status: 'Cancelled'` instead of `deleteOne()`. | Preserves historical records for cancellation analytics and frees the doctor's slot. |
| **Hard Delete** | `POST /api/auth/logout` | `sessions.deleteOne({ token })`. | Immediately invalidates the session token on sign-out. |
| **Business Rules (Trigger Equivalents)** | `server/routes/appointments.js` | Overlap interval check (`newStart < exEnd && newEnd > exStart`) before insert; auto-billing on status → `Completed`. | Replicates MySQL `BEFORE INSERT` and `AFTER UPDATE` triggers in application logic. |
| **Cryptographic Hashing & Timing-Safe Compare** | `server/utils/auth.js` | `crypto.scryptSync` + 16-byte random salt + `crypto.timingSafeEqual`. | Protects passwords even if DB is leaked; prevents timing side-channel attacks. |
| **Regex Escaping (Input Safety)** | `patients.js`, `appointments.js` | `.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')` before `new RegExp(...)`. | Prevents malformed input or regex injection crashes during search. |

---

## 2.4 Step-by-Step Flow: What Happens When You Book a New Patient?

1. **User (Browser):** Clicks `Appointments` → `Book Appointment` → `New Patient` → enters name, doctor, date, time, complaint → clicks `Confirm Booking`.
2. **Frontend (`Appointments.jsx` → `api.js`):** Sends `POST https://careledger-tu26.onrender.com/api/appointments` with JSON payload and `Authorization: Bearer <token>`.
3. **Backend (`server/routes/appointments.js`):**
   - Validates required fields (`400 Bad Request` if missing).
   - Queries `doctors.findOne({ doctor_id })` to verify the doctor exists and `is_active === true`.
   - Fetches all non-cancelled appointments for that doctor on that date.
   - Checks interval overlap: `newStart < exEnd && newEnd > exStart`.
     - If overlapping → immediately returns **`409 Conflict`**! **No new patient is created**, preventing orphan records.
4. **Database Writes (when slot is free):**
   - Calls `getNextSequence('patients')` → inserts new patient (`CL-2026-XXXX`) into `patients`.
   - Calls `getNextSequence('appointments')` → inserts new appointment (`status: 'Scheduled'`) into `appointments`.
5. **Response (`201 Created`):** Returns the saved appointment joined with patient, doctor, and department names. Frontend displays a teal confirmation banner and refreshes both lists.

---

# LEVEL 3: Professor & Viva Mastery

## 3.1 Real Code Snippets You Should Know

### Singleton Connection + Atlas Diagnostics (`server/db.js`)
```javascript
async function connectDB() {
  if (db) return db;
  validateUri();
  client = new MongoClient(uri, {
    serverApi: { version: ServerApiVersion.v1, strict: false, deprecationErrors: true },
    connectTimeoutMS: 10000,
    serverSelectionTimeoutMS: 10000,
  });
  await client.connect();
  await client.db('admin').command({ ping: 1 });
  db = client.db(dbName);
  return db;
}
```
*Why:* Reusing a single `MongoClient` avoids opening a new TCP/TLS connection per request (connection pooling).

### Atomic Sequence ID (`server/db.js`)
```javascript
async function getNextSequence(name) {
  const database = await getDB();
  const res = await database.collection('counters').findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return res.seq;
}
```
*Why:* `findOneAndUpdate` is atomic on a single document in MongoDB, eliminating race conditions when assigning IDs.

### Double-Booking Overlap Formula (`server/routes/appointments.js`)
```javascript
const newStart = timeToMinutes(normalizedTime);
const newEnd = newStart + dur;
const conflict = sameDayAppts.find((a) => {
  const exStart = timeToMinutes(a.slot_time);
  const exEnd = exStart + (a.duration_minutes || 30);
  return newStart < exEnd && newEnd > exStart;
});
```
*Why:* Two intervals `[A, B)` and `[C, D)` overlap **if and only if** `A < D && B > C`. Adjacent back-to-back slots like `10:00–10:30` and `10:30–11:00` are allowed cleanly.

### Salted `scrypt` Password Verification (`server/utils/auth.js`)
```javascript
function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}
```
*Why:* `scrypt` is memory-hard (slows down brute-force attacks), random salts prevent rainbow-table lookups, and `timingSafeEqual` prevents timing attacks.

---

## 3.2 Honest Architectural Trade-Offs & Limitations (Impresses Examiners!)

If a professor asks *"What are the weaknesses of your current implementation?"*, answering honestly shows real engineering maturity:

1. **Frontend-only RBAC for data routes:** `App.jsx` hides `SQL Lab` and `Design` from non-Admins and gates the dashboard behind `<Login />`, and `/api/auth/me` validates Bearer tokens on the server. However, `/api/overview`, `/api/patients`, `/api/appointments`, `/api/doctors`, and `/api/insights` do not yet enforce an Express auth/role middleware. *Fix:* Add a reusable `requireAuth` / `requireRole('Admin')` middleware.
2. **No multi-document ACID transactions on API writes:** In `POST /api/appointments` (creating a new patient + appointment) and `PATCH /api/appointments/:id/status` (updating status + creating a bill), we run sequential writes with pre-checks and unique indexes. *Fix:* Wrap both in `client.startSession()` + `session.withTransaction()` on MongoDB Atlas replica set.
3. **Referential integrity in app code vs DB engine:** Unlike MySQL InnoDB (`ON DELETE RESTRICT` / `CASCADE`), MongoDB does not enforce foreign keys natively. Our Express routes validate `doctor_id` / `patient_id` and soft-cancel appointments instead of hard-deleting them.
4. **Master tables are seeded only:** Doctors, rooms, treatments, diagnoses, and prescriptions are populated by `seed_mongo.js`; runtime CRUD focuses on `users`, `sessions`, `patients` (create on booking), `appointments`, and `billing` (auto-create on completion).
5. **Minor doc drift:** `README.md` still notes earlier seed counts (`350` patients / `1,750` appointments), while the live `seed_mongo.js` seeds `120` patients / `320` appointments.

---

## 3.3 Tough Professor Questions & Model Answers

**Q1: Why did you choose MongoDB Atlas instead of MySQL if your schema looks relational?**
> "Because MongoDB Atlas gave us zero-setup cloud hosting with TLS, native JSON responses matching Express, TTL indexes for sessions, and a rich Aggregation Framework (`$lookup`, `$facet`, `$switch`). At the same time, keeping normalized references (like 3NF) prevents unbounded arrays and update anomalies. We also kept the MySQL 8+ scripts (`schema.sql`, `views.sql`, `queries.sql`) in `/database` to compare both paradigms directly."

**Q2: How do you handle `INNER JOIN` vs `LEFT JOIN` in MongoDB?**
> "Both use `$lookup` followed by `$unwind`. By default `$unwind` drops documents where the joined array is empty—that behaves like an `INNER JOIN`. Passing `{ preserveNullAndEmptyArrays: true }` keeps unmatched documents—that behaves like a `LEFT JOIN` (for example, keeping appointments that don't yet have a room, diagnosis, or bill)."

**Q3: Why not use Mongoose?**
> "We avoided an ORM/ODM intentionally so that every query, index, counter increment, and aggregation pipeline is written explicitly using the official `mongodb` driver. That keeps performance transparent and makes DBMS viva inspection honest."

**Q4: How do you prevent two people from booking the exact same slot at the same millisecond?**
> "Currently our overlap check queries existing non-cancelled appointments before inserting. To make it strictly race-free under concurrent load in production, we would wrap the check-and-insert inside a MongoDB multi-document transaction or add a unique partial index on `{ doctor_id: 1, appointment_date: 1, slot_time: 1 }` where `status != 'Cancelled'` for fixed-slot bookings."

**Q5: Explain `billing` and 3NF in one sentence.**
> "`billing` references `appointment_id` only—never `patient_id`—because `appointment_id` already uniquely determines `patient_id`, removing the transitive dependency `bill_id → appointment_id → patient_id`."

**Q6: How do `HAVING`, `RANK()`, `LAG()`, and moving averages map between SQL and your live MongoDB code?**
> "- `HAVING COUNT(*) >= 10` → `$match` **after** `$group` (in `noshow-by-dept-age`) or `$match: { 'appts.5': { $exists: true } }` (in `repeat-patients`).
> - `RANK()`, `LAG()`, running totals, and 3-month moving averages → computed cleanly right after the monthly `$group` stage inside `server/routes/insights.js` (and also written in pure SQL inside `database/queries.sql`)."

**Q7: Why does `client/src/api.js` use `VITE_API_URL`?**
> "During local development, Vite proxies `/api` to `http://localhost:5000`. In production, the frontend is on Vercel and the backend is on Render (two different domains), so `VITE_API_URL` points the browser to `https://careledger-tu26.onrender.com/api`."

**Q8: If someone logs in as a Receptionist, can they see `SQL Lab` or `Design`?**
> "No. In `client/src/App.jsx`, both tabs are flagged `adminOnly: true`, filtered out of the navigation bar for non-Admins, and blocked from rendering with an automatic fallback to `Overview`."

**Q9: Why is a compound index on `appointments (doctor_id, appointment_date, slot_time)` ordered that way?**
> "It follows the **equality-first prefix rule**: our overlap check always filters by exact `doctor_id` and exact `appointment_date`, then examines `slot_time`. That order maximizes index selectivity."

**Q10: How does Render reach MongoDB Atlas without a static IP?**
> "MongoDB Atlas Network Access allows `0.0.0.0/0` (necessary for dynamic outbound IPs on cloud free tiers), while access remains protected by TLS encryption and database user authentication stored safely in Render's Environment Variables (never in Git)."

---

## 3.4 60-Second Viva Cheat Sheet
- **Stack:** React 18 + Vite + Tailwind + Recharts (**Vercel**) → Node.js + Express + native `mongodb` driver (**Render**) → **MongoDB Atlas** (`careledger_db`).
- **Live Data:** `13` collections · `8` departments · `28` doctors · `20` rooms · `20` treatments · `120` patients · `320` appointments · `213` diagnoses · `427` prescriptions · `189` treatment links · `213` bills · `2` users.
- **Core DBMS Wins:** 3NF-style reference model · `appointment_treatments` M:N junction · no `patient_id` in `billing` · atomic `counters` · unique + compound + TTL indexes · `$lookup`/`$facet`/`$switch`/`$setUnion` · overlap guard before new-patient insert · auto-billing (+5% tax) · soft cancel · salted `scrypt` + `timingSafeEqual`.
- **Demo Logins:** Admin: `admin@careledger.in` / `admin123` (7 tabs) · Receptionist: `reception@careledger.in` / `staff123` (5 tabs).
- **SQL Comparison:** `database/schema.sql`, `database/views.sql`, `database/queries.sql` (MySQL 8+ reference).
