# CureSync — MongoDB, Mongoose, Multer & Postman

This version preserves the existing CureSync HTML/CSS/JavaScript screens and their legacy `CureSyncDB` storage bridge, while adding syllabus-focused Mongoose models, CRUD REST APIs, document uploads with Multer, and a Postman collection.

## 1. Install and configure

Requirements: Node.js 20+, MongoDB Community Server **or** MongoDB Atlas. Compass is optional (it is a GUI, not the database server).

```powershell
npm install
```

Copy `.env.example` to `.env` in the project root.

Local MongoDB:
```env
MONGODB_URI=mongodb://127.0.0.1:27017/curesync
PORT=3000
```

Atlas: create a cluster, create a database user, allow your current IP in Network Access, then paste the Atlas `mongodb+srv://...` URI into `MONGODB_URI`. Keep `.env` private.

Start:
```powershell
npm start
```
Open `http://localhost:3000`. Health check: `GET http://localhost:3000/api/health`.

## 2. Mongoose models, schema validation and populate

Models are in `models/index.js`: `Patient`, `Doctor`, `Appointment`, `Bed`, `Billing`, `Staff`, and `Upload`.

- Schemas describe the shape and rules of documents.
- Models are compiled from schemas and provide database methods.
- Validation includes required fields, minimum/maximum values, enums, and unique fields.
- References use MongoDB ObjectIds. `Appointment` references a `Patient` and a `Doctor`; `Billing` and `Bed` can reference a `Patient`.
- GET appointment, billing and bed endpoints call `.populate()` so referenced records are returned rather than only their ObjectIds.

## 3. CRUD API routes

All JSON endpoints use `Content-Type: application/json`.

| Resource | Endpoint | Methods |
|---|---|---|
| Patients | `/api/patients` | GET, POST |
| Patient by ID | `/api/patients/:id` | GET, PUT, DELETE |
| Doctors | `/api/doctors` | GET, POST |
| Doctor by ID | `/api/doctors/:id` | GET, PUT, DELETE |
| Appointments | `/api/appointments` | GET, POST |
| Appointment by ID | `/api/appointments/:id` | GET, PUT, DELETE |
| Beds | `/api/beds` | GET, POST |
| Billing | `/api/billing` | GET, POST |
| Staff | `/api/staff` | GET, POST |

The same `/:id` GET/PUT/DELETE pattern applies to beds, billing and staff too.

### Example request bodies

Create patient — `POST /api/patients`:
```json
{"name":"Aarav Sharma","email":"aarav@example.com","phone":"9876543210","age":28,"gender":"Male","bloodGroup":"B+"}
```

Create doctor — `POST /api/doctors`:
```json
{"name":"Dr Meera Singh","email":"meera@example.com","specialization":"Cardiology","department":"Cardiology"}
```

Create appointment — first copy the `_id` values returned by the patient and doctor POST requests:
```json
{"patient":"PATIENT_OBJECT_ID","doctor":"DOCTOR_OBJECT_ID","appointmentDate":"2026-12-01T10:30:00.000Z","reason":"Routine check-up","status":"Scheduled"}
```

Create bed:
```json
{"bedNumber":"G-101","ward":"General Ward","type":"General","status":"Available"}
```

Create bill (use a real patient ObjectId):
```json
{"patient":"PATIENT_OBJECT_ID","invoiceNumber":"INV-1001","amount":1500,"paidAmount":0,"status":"Pending","description":"Consultation and tests"}
```

Create staff:
```json
{"name":"Riya Verma","role":"Nurse","department":"Emergency","shift":"Morning"}
```

For updates use `PUT /api/<resource>/<id>` with the fields to update. Delete with `DELETE /api/<resource>/<id>`.

## 4. Multer file uploads

`POST /api/uploads` accepts `multipart/form-data` with:
- `file` — required file field (PDF, JPG, PNG or WEBP; max 5 MB)
- `patientId` — optional Patient ObjectId
- `category` — optional label, e.g. `Lab report` or `Prescription`

Example response includes the stored file path, original filename, MIME type, size and optional populated patient reference. Files are saved under `uploads/`; metadata is saved in MongoDB's `uploads` collection. View metadata with `GET /api/uploads`. Open a returned file at `http://localhost:3000/uploads/<filename>`.

This is a classroom/demo upload endpoint. For production, add authentication/authorization, stronger content inspection, malware scanning, and private file storage; do not upload real patient records to an unsecured demo.

## 5. Test using Postman

Import `postman/CureSync-API.postman_collection.json` into Postman. Run `Health Check`, then create a patient and doctor, copy their returned `_id` values into the collection variables `patientId` and `doctorId`, then create an appointment. The collection includes CRUD examples and a Multer upload request.

For the upload request select **Body → form-data**. Set key `file` to type **File** and choose a PDF/image. Optional `patientId` and `category` keys should be type Text. Postman automatically sets the multipart boundary; do not manually set `Content-Type`.

## 6. Existing CureSync pages and legacy records

The existing front-end pages still use `CureSyncDB`; this compatibility layer stores their existing key/value data in the `app_data` collection. The new syllabus CRUD APIs use separate Mongoose collections (`patients`, `doctors`, `appointments`, `beds`, `billings`, `staffs`, `uploads`). The old UI has not been rewritten to call the new resource APIs automatically; use the API collection in Postman to demonstrate the Mongoose CRUD syllabus routes.

## 7. Atlas vs local

The application uses the same Mongoose code for both. Only `MONGODB_URI` changes. Local URI example: `mongodb://127.0.0.1:27017/curesync`. Atlas URI is copied from Atlas and usually starts with `mongodb+srv://`.
