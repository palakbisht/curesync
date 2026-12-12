# Postman quick testing guide

1. Start MongoDB locally or set your Atlas URI in `.env`.
2. Run `npm install`, then `npm start`.
3. Import `postman/CureSync-API.postman_collection.json` in Postman.
4. Run Health Check.
5. Run Create Patient and Create Doctor. The collection automatically stores their IDs.
6. Run Create Appointment, then Get Appointments to see `patient` and `doctor` populated.
7. For upload, open Upload Patient Document, choose Body → form-data, select a local file for `file`, enable `patientId` if desired, and click Send. Supported: PDF/JPG/PNG/WEBP, up to 5 MB.
8. Run List Uploaded Files to see metadata in MongoDB.

For CRUD demonstration, use GET collection, POST create, PUT update, and DELETE by ID. Use a record ID from the response. Do not run DELETE against records you need to keep.
