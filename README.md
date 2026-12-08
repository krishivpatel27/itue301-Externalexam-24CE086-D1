# MediSlot Clinic Appointment Booking System

Full-stack clinic appointment booking platform built with React (Vite), Express.js, MongoDB (Mongoose), JWT, bcrypt, `node-cache`, and Node.js `EventEmitter`.

---

## MongoDB Setup

1. Install MongoDB Community Server locally (or create a free cluster on MongoDB Atlas).
2. Ensure MongoDB is running on `mongodb://127.0.0.1:27017/medislot` (or copy your Atlas connection string).
3. Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI`, `JWT_SECRET`, and `PORT`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_secret_key
   ```
4. Seed initial doctors (including one with `isAvailable: false`) and a demo doctor account (`doctor@medislot.com` / `doctor123`):
   ```bash
   cd backend
   npm run seed
   ```

---

## Backend Run Instructions

```bash
cd backend
npm install
npm start
# or: node server.js
```

Server starts on `http://localhost:5000` exposing `/api/v1/*` endpoints.

---

## Frontend Run Instructions

1. Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_URL=http://localhost:5000/api/v1`).
2. Install dependencies and start Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. Build production bundle (to inspect code-split chunks):
   ```bash
   npm run build
   ```

---

## Richardson Maturity Model (Task 3)

**Level Reached:** **Level 2 (HTTP Verbs & Status Codes over Resources)**

This API uses resource-oriented endpoints (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`) paired with appropriate HTTP methods (`GET`, `POST`, `PATCH`) and accurate status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not implement Level 3 HATEOAS hypermedia links in JSON responses.

---

## Frontend Bundle Size Evidence (Task 2)

Run `npm run build` inside `/frontend` before and after lazy loading `DoctorPanel`, and record the main JS chunk size below:

| Build Variant | Main JS Bundle Size | Separate DoctorPanel Chunk |
| --- | --- | --- |
| Before `React.lazy` (eager import) | _Record from `npm run build`_ | None (bundled in `index-*.js`) |
| After `React.lazy` + `Suspense` | _Record from `npm run build`_ | `DoctorPanel-*.js` |

---

## Cache Response-Time Evidence (Task 5b)

Test `GET /api/v1/doctors` in Postman (first call is `MISS`; next 3 calls within 60s are `HIT`; after `PATCH /api/v1/doctors/:id` or 60s TTL expiry, next call is `MISS`):

| Run | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | _Record in Postman_ | _Record in Postman_ |
| 2 | _Record in Postman_ | _Record in Postman_ |
| 3 | _Record in Postman_ | _Record in Postman_ |
| **Average** | _avg ms_ | _avg ms_ |

**Interpretation:** `X-Cache: HIT` responses are significantly faster because `node-cache` serves the serialized doctor list directly from process RAM instead of querying MongoDB over the network.

---

## Scaling Analysis (Task 5d)

Across 3 backend instances behind a load balancer, `node-cache` diverges per instance so stale availability can be served, the in-process `EventEmitter` only notifies the handling instance (and loses pending reminders if that instance crashes), and a non-atomic `findOne` slot-clash check allows race conditions when two instances read concurrently before writing. Replace `node-cache` with a shared Redis cache, replace the in-process `EventEmitter` with a durable message broker/queue (e.g., BullMQ on Redis or RabbitMQ), and enforce a MongoDB unique partial index on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status: { $ne: 'cancelled' }` (or MongoDB transactions). Storing cache, job state, and uniqueness constraints in shared external stores keeps every API instance stateless so any instance can safely handle any request.
