// =====================================================================
// CureSync — Shared Appointment Queue Data Layer
// =====================================================================
// This is the SINGLE source of truth for appointment data. It is loaded
// on index.html, patient.html and doctor.html (before app.js / patient.js
// / doctor.js) so that every page reads and writes the exact same
// "appointments" record in CureSyncDB, in the exact same shape.
//
// Appointment shape:
// {
//   id:             unique string
//   patientKey:     "<role>_<username>" of whoever booked it (used to
//                    scope an appointment to ONE logged-in patient so it
//                    never leaks to another patient)
//   patientUsername: raw logged-in username at the time of booking
//   name:           patient name typed into the booking form
//   age:            patient age typed into the booking form
//   doctor:         doctor display name, e.g. "Dr. Ananya Sharma"
//   date:           "YYYY-MM-DD" (may be "" if not provided)
//   time:           "HH:MM" (24h, from <input type="time">)
//   reason:         reason for visit typed into the booking form (may be "")
//   token:          queue token for this doctor, e.g. "A-028"
//   status:         "waiting" | "current" | "completed" | "cancelled" | "no-show"
//                    ("no-show" is set automatically for unfinished bookings
//                    whose date has passed — see expireStaleAppointments)
//   createdAt:      Date.now() when first booked
//   startedAt / completedAt / arrivedAt / cancelledAt: Date.now() stamps,
//                   set when that thing happens
//   startedAt:      set when the doctor presses "Start Consultation"
//   diagnosis / notes / advice / prescription[] / followUpDate:
//                   filled in by the doctor when completing the visit
//                   (notes are private to the doctor)
//   skippedAt:      set when the doctor marks the patient a no-show and
//                   sends them to the back of that day's queue
// }
// =====================================================================

(function (window) {

    var STORAGE_KEY = "appointments";
    var TOKEN_PREFIX = "queueTokenCounter_";
    var TOKEN_BASE = 27; // first token generated is A-028

    // ================= DOCTOR DIRECTORY =================
    // ONE list of doctors and specialties. The booking page, patient
    // page and symptom helper all read this, so they can't disagree.

    var DOCTORS = [
        { name: "Dr. Ananya Sharma", spec: "Cardiology" },
        { name: "Dr. Rahul Mehta", spec: "Orthopaedics" },
        { name: "Dr. Priya Kapoor", spec: "Paediatrics" }
    ];

    // ================= HELPERS =================

    function normalizeDoctorName(name) {
        return (name || "")
            .toString()
            .toLowerCase()
            .replace(/^dr\.?\s*/i, "")
            .trim();
    }

    function normalizeText(value) {
        return (value || "").toString().toLowerCase().trim();
    }

    function getLoggedInUser() {
        try {
            return JSON.parse(sessionStorage.getItem("loggedInUser"));
        } catch (e) {
            return null;
        }
    }

    // Ties an appointment to the ACCOUNT that booked it (not the free-text
    // "Patient Name" field), so one patient's appointment can never show
    // up for a different logged-in patient.
    function getPatientKey(user) {
        if (!user || !user.name) {
            return null;
        }
        var role = normalizeText(user.role || "patient");
        var name = normalizeText(user.name);
        return role + "_" + name;
    }

    function readRaw() {
        try {
            return JSON.parse(CureSyncDB.getItem(STORAGE_KEY)) || [];
        } catch (e) {
            return [];
        }
    }

    // Every read goes through here, so stale bookings are cleaned up
    // no matter which page (or tab) loads the data first.
    function loadAppointments() {
        var list = readRaw();
        if (expireStaleAppointments(list)) {
            saveAppointments(list);
        }
        return list;
    }

    function saveAppointments(list) {
        CureSyncDB.setItem(STORAGE_KEY, JSON.stringify(list));
    }

    function isActiveStatus(status) {
        return status === "waiting" || status === "current";
    }

    // ================= PAST BOOKINGS =================

    function pad2(n) { return n < 10 ? "0" + n : String(n); }

    function todayStr() {
        var d = new Date();
        return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
    }

    function nowTimeStr() {
        var d = new Date();
        return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
    }

    // Is this date (and optional time) already over? An empty date means "today".
    function isPastSlot(date, time) {
        var d = date || todayStr();
        var today = todayStr();
        if (d < today) { return true; }
        if (d === today && time && time < nowTimeStr()) { return true; }
        return false;
    }

    // { ok, message } — used by every booking / reschedule form and by the
    // data layer itself, so a past slot can't get in by any route.
    function validateSlot(date, time) {
        if (date && isNaN(new Date(date + "T00:00:00").getTime())) {
            return { ok: false, message: "Please enter a valid date." };
        }
        if (isPastSlot(date, time)) {
            return { ok: false, message: "That date and time has already passed. Please pick a future slot." };
        }
        return { ok: true, message: "" };
    }

    // Any waiting/current appointment dated BEFORE today was never finished,
    // so it is marked "no-show" and drops out of the queue. (Same-day
    // bookings are left alone: the doctor may simply be running late.)
    // Mutates `list`; returns true if anything changed.
    function expireStaleAppointments(list) {
        var today = todayStr();
        var doctors = {};
        var changed = false;

        list.forEach(function (a) {
            if (isActiveStatus(a.status) && a.date && a.date < today) {
                a.status = "no-show";
                a.noShowAt = Date.now();
                a.autoExpired = true;
                delete a.startedAt;
                doctors[a.doctor] = true;
                changed = true;
            }
        });

        Object.keys(doctors).forEach(function (doc) {
            reconcileDoctorQueue(list, doc);
        });

        return changed;
    }

    function generateToken(doctorName) {
        var key = TOKEN_PREFIX + normalizeDoctorName(doctorName);
        var stored = parseInt(CureSyncDB.getItem(key), 10);
        var current = isNaN(stored) ? TOKEN_BASE : stored;
        var next = current + 1;
        CureSyncDB.setItem(key, next);
        return "A-" + String(next).padStart(3, "0");
    }

    // Order: date, then "skipped" patients after everyone else on that date
    // (in the order they were skipped), then time, then booking order.
    function sortByQueueOrder(list) {
        return list.slice().sort(function (a, b) {
            var aDate = a.date || "";
            var bDate = b.date || "";
            if (aDate !== bDate) {
                return aDate < bDate ? -1 : 1;
            }
            var aSkip = a.skippedAt || 0;
            var bSkip = b.skippedAt || 0;
            if (aSkip !== bSkip) {
                return aSkip - bSkip;
            }
            var aTime = a.time || "";
            var bTime = b.time || "";
            if (aTime !== bTime) {
                return aTime < bTime ? -1 : 1;
            }
            return (a.createdAt || 0) - (b.createdAt || 0);
        });
    }

    // Recomputes, for ONE doctor, who is "current" (earliest active
    // appointment in queue order) vs "waiting" (everyone else active).
    // Completed / cancelled appointments are left untouched.
    function reconcileDoctorQueue(list, doctorName) {
        var normalized = normalizeDoctorName(doctorName);

        var doctorActive = sortByQueueOrder(
            list.filter(function (appointment) {
                return normalizeDoctorName(appointment.doctor) === normalized &&
                    isActiveStatus(appointment.status);
            })
        );

        doctorActive.forEach(function (appointment, index) {
            appointment.status = index === 0 ? "current" : "waiting";
        });
    }

    function formatTime12h(time24) {

        if (!time24 || time24.indexOf(":") === -1) {
            return time24 || "--";
        }

        var parts = time24.split(":");
        var hours = parseInt(parts[0], 10);
        var minutes = parts[1];

        var period = hours >= 12 ? "PM" : "AM";
        var hours12 = hours % 12;

        if (hours12 === 0) {
            hours12 = 12;
        }

        return hours12 + ":" + minutes + " " + period;
    }

    function formatDateDisplay(dateStr) {

        if (!dateStr) {
            return "";
        }

        var parsed = new Date(dateStr + "T00:00:00");

        if (isNaN(parsed.getTime())) {
            return dateStr;
        }

        return parsed.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    // ================= DOCTOR AVAILABILITY =================
    // Stored per doctor in CureSyncDB "doctorAvailability":
    //   { "<normalized name>": { days: { 0..6 (Sun..Sat): { on, start, end } },
    //                            daysOff: ["YYYY-MM-DD", ...] } }
    // A doctor with nothing saved has no restrictions.

    var AVAIL_KEY = "doctorAvailability";
    var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    var DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

    function todayLocal() {
        var d = new Date();
        function p(n) { return n < 10 ? "0" + n : String(n); }
        return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
    }

    function loadAllAvailability() {
        try {
            return JSON.parse(CureSyncDB.getItem(AVAIL_KEY)) || {};
        } catch (e) {
            return {};
        }
    }

    function getAvailability(doctor) {
        return loadAllAvailability()[normalizeDoctorName(doctor)] || null;
    }

    // data = null removes the doctor's restrictions
    function saveAvailability(doctor, data) {
        var all = loadAllAvailability();
        var key = normalizeDoctorName(doctor);
        if (data) { all[key] = data; } else { delete all[key]; }
        CureSyncDB.setItem(AVAIL_KEY, JSON.stringify(all));
    }

    function defaultAvailability() {
        var days = {};
        for (var i = 0; i < 7; i++) {
            days[i] = { on: i !== 0, start: "09:00", end: "17:00" };
        }
        return { days: days, daysOff: [] };
    }

    // time is optional — leave it out to check the day only.
    function checkAvailability(doctor, date, time) {

        var cfg = getAvailability(doctor);

        if (!cfg) {
            return { ok: true, message: "" };
        }

        var d = date || todayLocal();

        if ((cfg.daysOff || []).indexOf(d) >= 0) {
            return { ok: false, message: doctor + " is not available on " + formatDateDisplay(d) + "." };
        }

        var parsed = new Date(d + "T00:00:00");

        if (isNaN(parsed.getTime())) {
            return { ok: true, message: "" };
        }

        var dow = parsed.getDay();
        var day = cfg.days && cfg.days[dow];

        if (!day || !day.on) {
            return { ok: false, message: doctor + " doesn't see patients on " + DAY_NAMES[dow] + "s." };
        }

        if (time && (time < day.start || time >= day.end)) {
            return {
                ok: false,
                message: doctor + " sees patients " + formatTime12h(day.start) + " – " +
                    formatTime12h(day.end) + " on " + DAY_NAMES[dow] + "s."
            };
        }

        return { ok: true, message: "" };
    }

    // Short human-readable summary, e.g. "Mon–Sat 9:00 AM–5:00 PM, Sun off · Off: 12 Nov 2026"
    function describeAvailability(doctor) {

        var cfg = getAvailability(doctor);

        if (!cfg) {
            return "";
        }

        var groups = [];

        DAY_ORDER.forEach(function (dow) {
            var day = cfg.days && cfg.days[dow];
            var label = day && day.on ? formatTime12h(day.start) + "–" + formatTime12h(day.end) : "off";
            var last = groups[groups.length - 1];
            if (last && last.label === label) { last.to = dow; } else { groups.push({ from: dow, to: dow, label: label }); }
        });

        var text = groups.map(function (g) {
            var days = g.from === g.to ? DAY_SHORT[g.from] : DAY_SHORT[g.from] + "–" + DAY_SHORT[g.to];
            return g.label === "off" ? days + " off" : days + " " + g.label;
        }).join(", ");

        var today = todayLocal();
        var offs = (cfg.daysOff || []).filter(function (d) { return d >= today; }).sort().slice(0, 3);

        if (offs.length) {
            text += " · Off: " + offs.map(formatDateDisplay).join(", ");
        }

        return text;
    }

    // ================= PUBLIC API =================

    // Returns null (and books nothing) if the slot is in the past.
    function createAppointment(data) {

        if (!validateSlot(data.date, data.time).ok) {
            return null;
        }

        var list = loadAppointments();
        var user = getLoggedInUser();

        var appointment = {
            id: "apt_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
            patientKey: getPatientKey(user),
            patientUsername: user ? user.name : "",
            name: data.name,
            age: data.age,
            doctor: data.doctor,
            date: data.date || "",
            time: data.time,
            reason: data.reason || "",
            token: generateToken(data.doctor),
            status: "waiting",
            createdAt: Date.now()
        };

        list.push(appointment);

        reconcileDoctorQueue(list, data.doctor);

        saveAppointments(list);

        return appointment;
    }

    // Full edit (used by Reschedule — can also touch name/age/doctor).
    // Puts the appointment back into "waiting" and lets reconciliation
    // recalculate current/waiting order for the (possibly new) doctor.
    function updateAppointment(id, updates) {

        if (updates.date !== undefined || updates.time !== undefined) {
            var existing = loadAppointments().filter(function (a) { return a.id === id; })[0];
            var newDate = updates.date !== undefined ? updates.date : (existing && existing.date);
            var newTime = updates.time !== undefined ? updates.time : (existing && existing.time);
            if (!validateSlot(newDate, newTime).ok) {
                return null;
            }
        }

        var list = loadAppointments();

        var appt = list.find(function (a) {
            return a.id === id;
        });

        if (!appt) {
            return null;
        }

        var oldDoctor = appt.doctor;

        if (updates.name !== undefined) appt.name = updates.name;
        if (updates.age !== undefined) appt.age = updates.age;
        if (updates.date !== undefined) appt.date = updates.date;
        if (updates.time !== undefined) appt.time = updates.time;
        if (updates.reason !== undefined) appt.reason = updates.reason;

        // A reschedule gives the patient a fresh place in the queue.
        if (updates.date !== undefined || updates.time !== undefined) {
            delete appt.skippedAt;
            delete appt.startedAt;
        }
        if (updates.doctor !== undefined && updates.doctor !== "") appt.doctor = updates.doctor;

        if (isActiveStatus(appt.status)) {
            appt.status = "waiting";
        }

        reconcileDoctorQueue(list, oldDoctor);

        if (normalizeDoctorName(appt.doctor) !== normalizeDoctorName(oldDoctor)) {
            reconcileDoctorQueue(list, appt.doctor);
        }

        saveAppointments(list);

        return appt;
    }

    function rescheduleAppointment(id, newDate, newTime) {
        return updateAppointment(id, { date: newDate, time: newTime });
    }

    function cancelAppointment(id) {

        var list = loadAppointments();

        var appt = list.find(function (a) {
            return a.id === id;
        });

        if (!appt) {
            return null;
        }

        var doctor = appt.doctor;

        appt.status = "cancelled";
        appt.cancelledAt = Date.now();

        reconcileDoctorQueue(list, doctor);

        saveAppointments(list);

        return appt;
    }

    // Records the consultation outcome on an appointment object.
    function applyConsultation(appt, details) {

        details = details || {};

        appt.diagnosis = (details.diagnosis || "").toString().trim();
        appt.notes = (details.notes || "").toString().trim();
        appt.advice = (details.advice || "").toString().trim();
        appt.followUpDate = details.followUpDate || "";
        appt.prescription = (details.prescription || []).filter(function (row) {
            return row && row.medicine && row.medicine.trim();
        }).map(function (row) {
            return {
                medicine: row.medicine.trim(),
                dosage: (row.dosage || "").trim(),
                duration: (row.duration || "").trim()
            };
        });
        appt.consultSavedAt = Date.now();
    }

    // Doctor presses "Start Consultation" on the current patient.
    function startConsultation(doctorName) {

        var list = loadAppointments();
        var normalized = normalizeDoctorName(doctorName);

        var current = list.find(function (a) {
            return normalizeDoctorName(a.doctor) === normalized && a.status === "current";
        });

        if (!current) {
            return null;
        }

        if (!current.startedAt) {
            current.startedAt = Date.now();
            saveAppointments(list);
        }

        return current;
    }

    // details (optional): { diagnosis, notes, advice, prescription:[{medicine,dosage,duration}], followUpDate }
    function completeCurrent(doctorName, details) {

        var list = loadAppointments();
        var normalized = normalizeDoctorName(doctorName);

        var current = list.find(function (a) {
            return normalizeDoctorName(a.doctor) === normalized && a.status === "current";
        });

        if (!current) {
            return null;
        }

        current.status = "completed";
        current.completedAt = Date.now();

        if (details) {
            applyConsultation(current, details);
        }

        reconcileDoctorQueue(list, doctorName);

        saveAppointments(list);

        return current;
    }

    // Edit the notes / prescription / follow-up of a finished visit.
    function saveConsultation(id, details) {

        var list = loadAppointments();

        var appt = list.find(function (a) {
            return a.id === id;
        });

        if (!appt) {
            return null;
        }

        applyConsultation(appt, details);

        saveAppointments(list);

        return appt;
    }

    // Doctor marks the current patient a no-show: they go to the back of
    // that date's queue and the next waiting patient becomes current.
    // Returns the skipped appointment, or null if there is nobody to skip
    // to (a lone patient can't be skipped).
    function skipCurrent(doctorName) {

        var list = loadAppointments();
        var normalized = normalizeDoctorName(doctorName);

        var active = list.filter(function (a) {
            return normalizeDoctorName(a.doctor) === normalized && isActiveStatus(a.status);
        });

        var current = active.find(function (a) {
            return a.status === "current";
        });

        if (!current || active.length < 2) {
            return null;
        }

        current.skippedAt = Date.now();
        current.status = "waiting";
        delete current.startedAt;

        reconcileDoctorQueue(list, doctorName);

        saveAppointments(list);

        return current;
    }

    // The one active (waiting/current) appointment belonging to this
    // patient account, if any.
    function getPatientAppointment(patientKey) {

        if (!patientKey) {
            return null;
        }

        var mine = loadAppointments().filter(function (a) {
            return a.patientKey === patientKey && isActiveStatus(a.status);
        });

        mine = sortByQueueOrder(mine);

        return mine[0] || null;
    }

    // Most recent booking for this patient account, of ANY status —
    // used to drive the progress bar (so "Completed" / "Cancelled"
    // states can be reflected right after they happen).
    function getPatientLatestAppointment(patientKey) {

        if (!patientKey) {
            return null;
        }

        var mine = loadAppointments().filter(function (a) {
            return a.patientKey === patientKey;
        });

        mine.sort(function (a, b) {
            return (b.createdAt || 0) - (a.createdAt || 0);
        });

        return mine[0] || null;
    }

    // The live queue for a doctor: active appointments only, in queue
    // order, so queue[0] is always "current" and queue[1] is "next".
    function getDoctorQueue(doctorName) {

        var normalized = normalizeDoctorName(doctorName);

        var active = loadAppointments().filter(function (a) {
            return normalizeDoctorName(a.doctor) === normalized && isActiveStatus(a.status);
        });

        return sortByQueueOrder(active);
    }

    // Every appointment (any status) for a doctor, in queue order —
    // used for the full appointments table / history.
    function getDoctorAppointments(doctorName) {

        var normalized = normalizeDoctorName(doctorName);

        var mine = loadAppointments().filter(function (a) {
            return normalizeDoctorName(a.doctor) === normalized;
        });

        return sortByQueueOrder(mine);
    }

    function markArrived(ref) {
        var list = loadAppointments(), r = String(ref).trim().toUpperCase().replace(/^CS:/, "");
        var a = list.find(function (x) { return isActiveStatus(x.status) && (String(x.id).toUpperCase() === r || String(x.token).toUpperCase() === r); });
        if (!a) { return null; }
        a.arrivedAt = a.arrivedAt || Date.now();
        // Reception check-in creates the consultation bill exactly once.
        // Repeated scans also re-check billing, so a transient save failure can be retried.
        try {
                var rawBills = CureSyncDB.getItem("hmsBills"), bills = rawBills ? JSON.parse(rawBills) : [];
                var consultKey = a.id || (normalizeDoctorName(a.doctor) + "|" + a.token);
                var already = bills.some(function (b) { return !b.void && (b.items || []).some(function (it) { return it.consult === consultKey; }); });
                if (!already) {
                    var rawFees = CureSyncDB.getItem("hmsDocFees"), fees = rawFees ? JSON.parse(rawFees) : {};
                    var rawSettings = CureSyncDB.getItem("hmsBillSettings"), settings = rawSettings ? JSON.parse(rawSettings) : { defaultFee: 500 };
                    var fee = fees[String(a.doctor || "").trim().toLowerCase()];
                    fee = fee != null && fee !== "" ? Number(fee) : Number(settings.defaultFee || 500);
                    if (!isFinite(fee) || fee < 0) fee = 0;
                    var no = bills.reduce(function (m, b) { return Math.max(m, Number(b.no) || 1000); }, 1000) + 1;
                    bills.push({ id: "B" + no, no: no, patient: a.name, patientId: a.patientId || a.patientKey || "", doctor: a.doctor || "", appointmentId: a.id || "", created: Date.now(), discount: 0, payments: [], items: [{ d: "Consultation — " + (a.doctor || "Doctor"), q: 1, r: fee, category: "Consultation", date: a.date || "", patientId: a.patientId || a.patientKey || "", consult: consultKey }] });
                    CureSyncDB.setItem("hmsBills", JSON.stringify(bills));
                }
        } catch (billingError) { console.warn("Consultation bill could not be generated:", billingError); }
        saveAppointments(list);
        return a;
    }

    window.CureSyncQueue = {
        normalizeDoctorName: normalizeDoctorName,
        getLoggedInUser: getLoggedInUser,
        getPatientKey: getPatientKey,
        loadAppointments: loadAppointments,
        saveAppointments: saveAppointments,
        isActiveStatus: isActiveStatus,
        sortByQueueOrder: sortByQueueOrder,
        formatTime12h: formatTime12h,
        formatDateDisplay: formatDateDisplay,
        DOCTORS: DOCTORS,
        todayStr: todayStr,
        isPastSlot: isPastSlot,
        validateSlot: validateSlot,
        expireStaleAppointments: expireStaleAppointments,
        createAppointment: createAppointment,
        updateAppointment: updateAppointment,
        rescheduleAppointment: rescheduleAppointment,
        cancelAppointment: cancelAppointment,
        completeCurrent: completeCurrent,
        skipCurrent: skipCurrent,
        startConsultation: startConsultation,
        saveConsultation: saveConsultation,
        getAvailability: getAvailability,
        saveAvailability: saveAvailability,
        defaultAvailability: defaultAvailability,
        checkAvailability: checkAvailability,
        describeAvailability: describeAvailability,
        markArrived: markArrived,
        getPatientAppointment: getPatientAppointment,
        getPatientLatestAppointment: getPatientLatestAppointment,
        getDoctorQueue: getDoctorQueue,
        getDoctorAppointments: getDoctorAppointments
    };

})(window);