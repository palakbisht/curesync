// =====================================================================
// SHARED APPOINTMENT DATA LAYER
// =====================================================================
// Single source of truth for appointment data. The Home page (app.js),
// the Patient dashboard (patient.js) and the Doctor dashboard
// (doctor.js) all read/write appointments through the functions below
// instead of each keeping their own copy of the logic, so:
//
//   - every appointment is tied to the account that booked it
//     (patientId), not just whatever name was typed into the form
//   - booking, cancelling and rescheduling all go through one place
//   - every page that reads CureSyncDB.appointments sees the same
//     shape of data and the same rules
//
// Load this file BEFORE app.js / patient.js / doctor.js.
// =====================================================================

var APPOINTMENTS_KEY = "appointments";


// ================= LOGGED-IN USER / OWNERSHIP =================

function getLoggedInUser() {

    try {
        return JSON.parse(sessionStorage.getItem("loggedInUser"));
    } catch (e) {
        return null;
    }

}

// A stable id for whichever account is logged in (role + name,
// normalised) so an appointment can be tied to the exact account
// that booked it, independent of the "Patient Name" typed into the
// booking form (which may be a relative's name, a different
// spelling, etc).
function getPatientKey(user) {

    if (!user || !user.name) {
        return null;
    }

    let role = (user.role || "patient").toString().toLowerCase().trim();
    let name = user.name.toString().toLowerCase().trim();

    return role + "_" + name;

}


// ================= ID GENERATION =================

function generateAppointmentId() {

    return (
        "apt_" +
        Date.now().toString(36) +
        "_" +
        Math.random().toString(36).slice(2, 8)
    );

}


// ================= STORAGE =================

function loadAppointments() {

    try {
        return JSON.parse(CureSyncDB.getItem(APPOINTMENTS_KEY)) || [];
    } catch (e) {
        return [];
    }

}

function saveAppointments(list) {

    CureSyncDB.setItem(APPOINTMENTS_KEY, JSON.stringify(list));

    // "storage" only fires in OTHER tabs/pages, so also broadcast a
    // same-tab event any page can listen for to refresh its own view
    // the moment appointment data changes.
    window.dispatchEvent(new CustomEvent("appointments:changed"));

}

function getAppointmentStatus(appointment) {

    return (appointment && appointment.status) || "scheduled";

}


// ================= OWNERSHIP-AWARE QUERIES =================

// Every appointment that belongs to the currently logged-in patient,
// most recently created first. Empty array if nobody is logged in.
function getMyAppointments() {

    let key = getPatientKey(getLoggedInUser());

    if (!key) {
        return [];
    }

    return loadAppointments()
        .filter(function (appointment) {
            return appointment.patientId === key;
        })
        .sort(function (a, b) {
            return (b.createdAt || 0) - (a.createdAt || 0);
        });

}

// The single appointment that should drive the "My Appointment" card
// and the progress bar for whoever is logged in right now:
//   1. whichever one is actively "current" (in consultation)
//   2. otherwise the next "scheduled" one
//   3. otherwise the most recently "completed" one
//   4. otherwise null (nothing to show -> default state)
// Cancelled appointments are never returned here.
function getActiveAppointmentForCurrentPatient() {

    let mine = getMyAppointments().filter(function (appointment) {
        return getAppointmentStatus(appointment) !== "cancelled";
    });

    return (
        mine.find(function (a) { return getAppointmentStatus(a) === "current"; }) ||
        mine.find(function (a) { return getAppointmentStatus(a) === "scheduled"; }) ||
        mine.find(function (a) { return getAppointmentStatus(a) === "completed"; }) ||
        null
    );

}


// ================= MUTATIONS =================

// Books a new appointment for whoever is currently logged in.
// details: { name, age, doctor, time, date }
// Returns { ok: true, appointment } or { ok: false, error }.
function bookAppointment(details) {

    let user = getLoggedInUser();

    if (!user) {
        return { ok: false, error: "Please login first to book an appointment." };
    }

    details = details || {};

    let name = (details.name || "").toString().trim();
    let age = (details.age || "").toString().trim();
    let doctor = (details.doctor || "").toString().trim();
    let time = (details.time || "").toString().trim();
    let date = (details.date || "").toString().trim();

    if (!name || !age || !doctor || !time) {
        return { ok: false, error: "Please fill in all the fields." };
    }

    let appointments = loadAppointments();

    let conflict = appointments.some(function (appointment) {

        return (
            getAppointmentStatus(appointment) !== "cancelled" &&
            (appointment.doctor || "").toLowerCase() === doctor.toLowerCase() &&
            appointment.time === time &&
            (appointment.date || "") === date
        );

    });

    if (conflict) {
        return {
            ok: false,
            error: doctor + " already has an appointment at " + time + ". Please choose another time."
        };
    }

    let appointment = {
        id: generateAppointmentId(),
        patientId: getPatientKey(user),
        bookedBy: user.name,
        name: name,
        age: age,
        doctor: doctor,
        time: time,
        date: date,
        status: "scheduled",
        createdAt: Date.now()
    };

    appointments.push(appointment);

    saveAppointments(appointments);

    return { ok: true, appointment: appointment };

}

// Cancels an appointment that belongs to the current patient. The
// record is kept (status "cancelled") rather than deleted, so the
// doctor's table still shows it as history, but it drops out of the
// queue / "active appointment" calculations immediately.
function cancelAppointment(id) {

    let key = getPatientKey(getLoggedInUser());

    let appointments = loadAppointments();

    let target = appointments.find(function (a) { return a.id === id; });

    if (!target) {
        return { ok: false, error: "Appointment not found." };
    }

    if (!key || target.patientId !== key) {
        return { ok: false, error: "You can only cancel your own appointments." };
    }

    if (getAppointmentStatus(target) === "completed") {
        return { ok: false, error: "A completed appointment can't be cancelled." };
    }

    if (getAppointmentStatus(target) === "cancelled") {
        return { ok: true }; // already cancelled, nothing to do
    }

    target.status = "cancelled";
    target.cancelledAt = Date.now();

    saveAppointments(appointments);

    return { ok: true };

}

// Updates doctor/date/time/name/age on an existing appointment that
// belongs to the current patient, and puts it back into the
// "scheduled" queue at its new slot.
// details: { name, age, doctor, time, date }
function rescheduleAppointment(id, details) {

    let key = getPatientKey(getLoggedInUser());

    let appointments = loadAppointments();

    let target = appointments.find(function (a) { return a.id === id; });

    if (!target) {
        return { ok: false, error: "Appointment not found." };
    }

    if (!key || target.patientId !== key) {
        return { ok: false, error: "You can only reschedule your own appointments." };
    }

    if (getAppointmentStatus(target) === "completed") {
        return { ok: false, error: "A completed appointment can't be rescheduled." };
    }

    if (getAppointmentStatus(target) === "cancelled") {
        return { ok: false, error: "A cancelled appointment can't be rescheduled — please book a new one." };
    }

    details = details || {};

    let name = (details.name || "").toString().trim();
    let age = (details.age || "").toString().trim();
    let doctor = (details.doctor || "").toString().trim();
    let time = (details.time || "").toString().trim();
    let date = (details.date || "").toString().trim();

    if (!name || !age || !doctor || !time) {
        return { ok: false, error: "Please fill in all the fields." };
    }

    let conflict = appointments.some(function (appointment) {

        return (
            appointment.id !== id &&
            getAppointmentStatus(appointment) !== "cancelled" &&
            (appointment.doctor || "").toLowerCase() === doctor.toLowerCase() &&
            appointment.time === time &&
            (appointment.date || "") === date
        );

    });

    if (conflict) {
        return {
            ok: false,
            error: doctor + " already has an appointment at " + time + ". Please choose another time."
        };
    }

    target.name = name;
    target.age = age;
    target.doctor = doctor;
    target.time = time;
    target.date = date;
    target.status = "scheduled";
    target.rescheduledAt = Date.now();

    saveAppointments(appointments);

    return { ok: true, appointment: target };

}