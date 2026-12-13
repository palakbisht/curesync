// =========================================================
// CureSync — Doctor Page
// =========================================================
// All appointment / queue data comes from the shared
// CureSyncQueue data layer (queue.js) — the same CureSyncDB
// record that patient.html reads and writes. Every number, the
// Current Appointment card, the table, the insights, the
// notifications and the details drawer are derived live from it.
//
// Consultation flow:  Up next -> Start Consultation -> Completed
// (notes + prescription + follow-up form) -> prescription visible
// to the patient on patient.html.

(function () {

    var Q = window.CureSyncQueue;


    // ================= SMALL HELPERS =================

    // Patient names / reasons are typed by users, so anything that
    // goes into innerHTML is escaped first.
    function esc(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function $(id) {
        return document.getElementById(id);
    }

    function pad(n) {
        return n < 10 ? "0" + n : String(n);
    }

    function fmtDate(d) {
        return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    }

    function todayStr() {
        return fmtDate(new Date());
    }

    function addDays(dateStr, n) {
        var p = dateStr.split("-");
        return fmtDate(new Date(+p[0], +p[1] - 1, +p[2] + n));
    }

    function formatStamp(ts) {
        if (!ts) {
            return "—";
        }
        return new Date(ts).toLocaleString("en-GB", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function formatClock(ts) {
        return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }

    // Appointments booked without a date count as "today".
    function apptDate(appointment) {
        return appointment.date || todayStr();
    }

    function findAppointment(id) {
        return Q.loadAppointments().filter(function (a) { return a.id === id; })[0] || null;
    }

    // "In consultation" only once the doctor has pressed Start.
    function isStarted(a) {
        return a.status === "current" && !!a.startedAt;
    }

    function sameName(a, b) {
        return (a || "").toString().toLowerCase().trim() === (b || "").toString().toLowerCase().trim();
    }

    function samePerson(a, b) {
        return a.patientKey === b.patientKey && sameName(a.name, b.name);
    }

    function fmtDuration(ms) {
        var s = Math.round(ms / 1000);
        if (s < 60) {
            return s + " sec";
        }
        var m = ms / 60000;
        return (m < 10 ? m.toFixed(1) : Math.round(m)) + " min";
    }


    // ================= DOCTOR PROFILES =================
    // One place for each doctor's details, keyed by name. Add a
    // doctor here and the page, the picker and the profile card
    // all pick them up. Specialties match the booking page (home.js).
    // Only details that have been confirmed belong here. Anything not
    // filled in is left empty and the page shows "Not provided yet"
    // instead of made-up credentials. TO FILL IN: Dr. Rahul Mehta and
    // Dr. Priya Kapoor (qualifications, certifications) and every
    // doctor's experience.

    var DOCTOR_PROFILES = {

        "Dr. Ananya Sharma": {
            specialty: "Cardiology",
            qualifications: [
                { title: "MBBS", where: "All India Institute of Medical Sciences (AIIMS), New Delhi", years: "2010 – 2015" },
                { title: "MD (Cardiology)", where: "PGIMER, Chandigarh", years: "2015 – 2018" },
                { title: "DM (Cardiology)", where: "AIIMS, New Delhi", years: "2018 – 2021" },
                { title: "Fellowship in Interventional Cardiology", where: "Apollo Hospitals, Chennai", years: "2021 – 2022" }
            ],
            certifications: [
                "Advanced Cardiac Life Support (ACLS)",
                "European Society of Cardiology (ESC) Certification"
            ],
            experience: []
        },

        "Dr. Rahul Mehta": {
            specialty: "Orthopaedics",
            qualifications: [],
            certifications: [],
            experience: []
        },

        "Dr. Priya Kapoor": {
            specialty: "Paediatrics",
            qualifications: [],
            certifications: [],
            experience: []
        }
    };

    function profileFor(name) {
        var wanted = Q.normalizeDoctorName(name);
        var base = null;
        var keys = Object.keys(DOCTOR_PROFILES);
        for (var i = 0; i < keys.length; i++) {
            if (Q.normalizeDoctorName(keys[i]) === wanted) { base = DOCTOR_PROFILES[keys[i]]; break; }
        }
        var saved = {};
        try { saved = JSON.parse(CureSyncDB.getItem("hmsDoctorProfiles") || "{}") || {}; } catch (e) {}
        var custom = saved[wanted] || {};
        return Object.assign({ specialty: "", qualifications: [], certifications: [], experience: [], qualificationText: "", experienceYears: 0 }, base || {}, custom);
    }


    // ================= WHICH DOCTOR IS THIS? =================
    // A logged-in doctor always sees their own page. Admin and
    // receptionist accounts get a picker to choose whose schedule
    // to look at (remembered for the browser session).

    var PICK_KEY = "doctorPageDoctor";
    var loggedInUser = Q.getLoggedInUser();
    var role = loggedInUser && loggedInUser.role ? String(loggedInUser.role).toLowerCase() : "";
    var isDoctor = role === "doctor";
    var doctorNames = Object.keys(DOCTOR_PROFILES);

    function readPick() {
        try { return sessionStorage.getItem(PICK_KEY); } catch (e) { return null; }
    }

    function writePick(name) {
        try { sessionStorage.setItem(PICK_KEY, name); } catch (e) { /* ignore */ }
    }

    var currentDoctorName = isDoctor
        ? loggedInUser.name
        : (readPick() || doctorNames[0]);


    // ================= STATE =================

    var selectedDate = todayStr();   // the date shown in the table, stat cards and insights
    // If there is no appointment today, land on the nearest upcoming appointment date.
    var initialSchedule = Q.getDoctorAppointments(currentDoctorName);
    var todayHasAppointments = initialSchedule.some(function (a) { return apptDate(a) === todayStr() && a.status !== "cancelled"; });
    if (!todayHasAppointments) {
        var upcoming = initialSchedule.filter(function (a) { return apptDate(a) >= todayStr() && (a.status === "waiting" || a.status === "current"); }).sort(function (a, b) { return (apptDate(a) + " " + (a.time || "")).localeCompare(apptDate(b) + " " + (b.time || "")); });
        if (upcoming.length) selectedDate = apptDate(upcoming[0]);
    }
    var showAllDates = false;        // "View Full Schedule" toggle
    var statusFilter = "all";        // set by clicking a stat card
    var searchText = "";             // table search box
    var sortKey = "queue";           // table sort
    var activeTab = "qualifications";
    var drawerApptId = null;         // appointment shown in the drawer


    // ================= ELEMENTS =================

    var doctorAppointmentList = $("doctorAppointmentList");
    var currentAppointmentBox = $("currentAppointmentBox");
    var dateFilter = $("appointmentDateFilter");
    var fullScheduleBtn = $("fullScheduleBtn");
    var appointmentsHeading = $("appointmentsHeading");

    var statTotal = $("doctorTotalAppointments");
    var statSeen = $("doctorPatientsSeen");
    var statConsult = $("doctorPatientsAvailable");
    var statCompleted = $("doctorCompleted");

    var doctorPickerWrap = $("doctorPickerWrap");
    var doctorPicker = $("doctorPicker");

    var bellBtn = $("bellBtn");
    var bellCount = $("bellCount");
    var notifPanel = $("notifPanel");

    var drawer = $("detailDrawer");
    var drawerOverlay = $("drawerOverlay");
    var drawerBody = $("drawerBody");
    var drawerClose = $("drawerClose");
    var lastFocused = null;


    // ================= GENERIC MODAL HELPERS =================

    function openModal(modal, focusEl) {
        modal._opener = document.activeElement;
        modal.hidden = false;
        if (focusEl) { focusEl.focus(); }
    }

    function closeModal(modal) {
        if (modal.hidden) {
            return;
        }
        modal.hidden = true;
        if (modal._opener && modal._opener.focus) {
            modal._opener.focus();
        }
    }

    document.querySelectorAll("[data-close]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            closeModal($(btn.getAttribute("data-close")));
        });
    });

    document.querySelectorAll(".modal").forEach(function (modal) {
        modal.addEventListener("mousedown", function (e) {
            if (e.target === modal) { closeModal(modal); }
        });
    });


    // ================= DATE LABEL =================

    function dateLabel() {
        return selectedDate === todayStr() ? "Today" : Q.formatDateDisplay(selectedDate);
    }


    // ================= STAT CARDS =================
    // Calculated for the selected date; cancelled bookings are not
    // counted. "Patients Seen" increments only for completed consultations;
    // "Patients Available" is the live waiting queue for today.

    function renderStats() {

        var day = Q.getDoctorAppointments(currentDoctorName).filter(function (a) {
            return apptDate(a) === selectedDate && a.status !== "cancelled";
        });

        var completed = day.filter(function (a) { return a.status === "completed"; }).length;
        var available = Q.getDoctorAppointments(currentDoctorName).filter(function (a) { return apptDate(a) === todayStr() && a.status === "waiting"; }).length;

        statTotal.textContent = day.length;
        statSeen.textContent = completed;
        statConsult.textContent = available;
        statCompleted.textContent = completed;

        document.querySelectorAll(".stat-date").forEach(function (el) {
            el.textContent = dateLabel();
        });

        document.querySelectorAll(".quick-action .action-card").forEach(function (card) {
            var f = card.getAttribute("data-filter");
            card.classList.toggle("selected", statusFilter !== "all" && f === statusFilter);
        });
    }


    // ================= CHECK-IN INDICATOR =================

    function arrivalHtml(a) {

        if (!Q.isActiveStatus(a.status)) {
            return "";
        }

        return a.arrivedAt
            ? '<span class="arr arrived">Arrived ' + esc(formatClock(a.arrivedAt)) + "</span>"
            : '<span class="arr notarr">Not arrived</span>';
    }


    // ================= CURRENT APPOINTMENT + TOKENS =================
    // queue[0] is always "current" (called to the front) and queue[1]
    // "next". The consultation only begins when the doctor presses
    // Start Consultation; Completed opens the notes / prescription form.

    function renderCurrentAppointment() {

        var queue = Q.getDoctorQueue(currentDoctorName);

        var current = queue[0] || null;
        var next = queue[1] || null;

        var tokenSectionHtml = `
            <div class="token-section">

                <div class="current-token">
                    <small>Current Token</small>
                    <strong>${current ? esc(current.token) : "--"}</strong>
                </div>

                <div class="next-token">
                    <small>Next Token</small>
                    <strong>${next ? esc(next.token) : "--"}</strong>
                </div>

            </div>
        `;

        if (!current) {

            currentAppointmentBox.innerHTML = `
                <h4>Current Appointment</h4>

                ${tokenSectionHtml}

                <div class="no-appointments">
                    <i class="fa-regular fa-calendar-check"></i>
                    <strong>No patients in queue</strong>
                    <span>Once a patient books an appointment, they'll appear here automatically.</span>
                </div>
            `;

            return;
        }

        var started = isStarted(current);

        var actionsHtml = started
            ? `
                <button class="completed-btn" id="CompleteAppointment" type="button">
                    <i class="fa-solid fa-check"></i>
                    Write prescription &amp; complete
                </button>
                <div class="started-note">In consultation since ${esc(formatClock(current.startedAt))}</div>
            `
            : `
                <button class="start-btn" id="StartConsultation" type="button">
                    <i class="fa-solid fa-play"></i>
                    Start Consultation
                </button>

                <button class="next-patient-btn" id="SkipPatient" type="button" ${next ? "" : "disabled"}
                        title="Mark as no-show and move to the back of the queue">
                    <i class="fa-solid fa-forward"></i>
                    ${next ? "No-show — call " + esc(next.name) + " (" + esc(next.token) + ")" : "No one waiting"}
                </button>
            `;

        currentAppointmentBox.innerHTML = `
            <h4>Current Appointment</h4>

            ${tokenSectionHtml}

            <div class="appointment-content">

                <div class="patient-info">

                    <img src="admin.webp" class="patient-image" width="70" height="70" alt="">

                    <div class="patient-details">

                        <strong>
                            ${esc(current.name)}
                            <span class="token-badge">${esc(current.token)}</span>
                        </strong>

                        <span>Age: ${esc(current.age)}</span>

                        <span>${current.reason ? esc(current.reason) : "No reason given"}</span>

                        <div class="appointment-time">
                            <i class="fa-regular fa-clock"></i>
                            <span>${Q.formatTime12h(current.time)}</span>
                        </div>

                        <div class="arr-wrap">${arrivalHtml(current)}</div>

                    </div>

                </div>

                <div class="appointment-actions">
                    ${actionsHtml}
                </div>

            </div>
        `;

        var startBtn = $("StartConsultation");
        var completeBtn = $("CompleteAppointment");
        var skipBtn = $("SkipPatient");

        if (startBtn) {

            startBtn.addEventListener("click", function () {

                if (!current.arrivedAt &&
                    !confirm(current.name + " hasn't checked in at reception yet. Start the consultation anyway?")) {
                    return;
                }

                if (Q.startConsultation(currentDoctorName)) {
                    renderAll();
                }
            });
        }

        if (completeBtn) {

            completeBtn.addEventListener("click", function () {
                openConsult(current.id, "complete");
            });
        }

        if (skipBtn) {

            skipBtn.addEventListener("click", function () {

                if (skipBtn.disabled) {
                    return;
                }

                if (!confirm(current.name + " (" + current.token + ") will be marked as a no-show and moved to the back of the queue. Continue?")) {
                    return;
                }

                if (Q.skipCurrent(currentDoctorName)) {
                    renderAll();
                }
            });
        }
    }


    // ================= ALL APPOINTMENTS TABLE =================

    function matchesStatusFilter(appointment) {
        if (statusFilter === "seen") { return appointment.status === "completed"; }
        if (statusFilter === "consult") { return appointment.status === "waiting"; }
        if (statusFilter === "completed") { return appointment.status === "completed"; }
        return true;
    }

    function matchesSearch(appointment) {

        if (!searchText) {
            return true;
        }

        var hay = [appointment.name, appointment.token, appointment.reason].join(" ").toLowerCase();

        return hay.indexOf(searchText) !== -1;
    }

    var STATUS_RANK = { current: 0, waiting: 1, completed: 2, cancelled: 3, "no-show": 4 };

    function sortAppointments(list) {

        if (sortKey === "queue") {
            return list;
        }

        return list.slice().sort(function (a, b) {

            if (sortKey === "name") {
                return (a.name || "").toString().localeCompare((b.name || "").toString());
            }
            if (sortKey === "token") {
                return (a.token || "").toString().localeCompare((b.token || "").toString());
            }
            if (sortKey === "status") {
                return (STATUS_RANK[a.status] - STATUS_RANK[b.status]) || ((a.createdAt || 0) - (b.createdAt || 0));
            }
            if (sortKey === "recent") {
                return (b.createdAt || 0) - (a.createdAt || 0);
            }
            return 0;
        });
    }

    function statusInfo(appointment) {

        if (isStarted(appointment)) { return { cls: "consultation", label: "In consultation" }; }
        if (appointment.status === "current") { return { cls: "upnext", label: "Up next" }; }
        if (appointment.status === "completed") { return { cls: "completed", label: "Completed" }; }
        if (appointment.status === "cancelled") { return { cls: "cancelled", label: "Cancelled" }; }
        if (appointment.status === "no-show") { return { cls: "cancelled", label: "No-show" }; }
        if (appointment.skippedAt) { return { cls: "skipped", label: "Skipped" }; }

        return { cls: "waiting", label: "Waiting" };
    }

    function renderDoctorAppointments() {

        var all = Q.getDoctorAppointments(currentDoctorName);

        var inScope = showAllDates
            ? all
            : all.filter(function (a) { return apptDate(a) === selectedDate; });

        var visible = sortAppointments(inScope.filter(matchesStatusFilter).filter(matchesSearch));

        fullScheduleBtn.textContent = showAllDates ? "Show selected date only" : "View Full Schedule";
        appointmentsHeading.textContent = showAllDates ? "Full Schedule" : "Appointments";

        if (visible.length === 0) {

            var title = "No appointments";
            var hint = "Appointments patients book will show up here automatically.";

            if (inScope.length > 0) {
                title = "No matching appointments";
                hint = "Clear the search box, or click “Total Appointments” above to remove the filter.";
            } else if (!showAllDates && all.length > 0) {
                title = "No appointments on " + dateLabel().toLowerCase();
                hint = "Pick another date, or view the full schedule.";
            }

            doctorAppointmentList.innerHTML = `
                <div class="no-appointments">
                    <i class="fa-regular fa-calendar-check"></i>
                    <strong>${esc(title)}</strong>
                    <span>${esc(hint)}</span>
                </div>
            `;

            return;
        }

        doctorAppointmentList.innerHTML = visible.map(function (appointment) {

            var st = statusInfo(appointment);

            var timeCell = Q.formatTime12h(appointment.time);

            if (showAllDates) {
                timeCell += '<small class="row-date">' + esc(Q.formatDateDisplay(apptDate(appointment))) + "</small>";
            }

            return `
                <div class="appointment-row">

                    <span class="token-cell">${esc(appointment.token)}</span>

                    <span${appointment.status === "current" ? ' class="current-time"' : ""}>${timeCell}</span>

                    <div class="patient-name">
                        <div class="patient-avatar">
                            <i class="fa-solid fa-user"></i>
                        </div>
                        <div class="pn-text">
                            <span>${esc(appointment.name)}</span>
                            ${arrivalHtml(appointment)}
                        </div>
                    </div>

                    <span class="reason-cell">${appointment.reason ? esc(appointment.reason) : "—"}</span>

                    <span class="status ${st.cls}">${st.label}</span>

                    <button type="button" class="view-btn" data-id="${esc(appointment.id)}">
                        View Details
                    </button>

                </div>
            `;
        }).join("");
    }

    // One click handler for every "View Details" button (rows are
    // re-created on each render).
    doctorAppointmentList.addEventListener("click", function (e) {

        var btn = e.target.closest(".view-btn");

        if (btn) {
            openDrawer(btn.getAttribute("data-id"), btn);
        }
    });

    $("apptSearch").addEventListener("input", function (e) {
        searchText = e.target.value.trim().toLowerCase();
        renderDoctorAppointments();
    });

    $("apptSort").addEventListener("change", function (e) {
        sortKey = e.target.value;
        renderDoctorAppointments();
    });


    // ================= DETAILS DRAWER =================

    function medicalFor(a) {

        // Saved by the patient on patient.html, per patient account.
        // Visits booked by staff have no patient account to read from.
        if (!a.patientKey || a.patientKey.indexOf("patient_") !== 0) {
            return null;
        }

        try {
            return JSON.parse(CureSyncDB.getItem("medicalRecords_" + a.patientKey));
        } catch (e) {
            return null;
        }
    }

    function drawerHtml(a) {

        var st = statusInfo(a);

        function row(label, value) {
            return '<div class="drawer-row"><span>' + label + "</span><strong>" + value + "</strong></div>";
        }

        var rows = [
            row("Token", esc(a.token)),
            row("Patient", esc(a.name)),
            row("Age", esc(a.age)),
            row("Reason for visit", a.reason ? esc(a.reason) : "—"),
            row("Doctor", esc(a.doctor)),
            row("Date", esc(a.date ? Q.formatDateDisplay(a.date) : "Not set")),
            row("Time", Q.formatTime12h(a.time)),
            row("Status", '<span class="status ' + st.cls + '">' + st.label + "</span>"),
            row("Booked", formatStamp(a.createdAt)),
            row("Checked in", a.arrivedAt ? formatStamp(a.arrivedAt) : "Not arrived")
        ];

        if (a.startedAt) { rows.push(row("Consultation started", formatStamp(a.startedAt))); }
        if (a.completedAt) { rows.push(row("Completed", formatStamp(a.completedAt))); }
        if (a.skippedAt) { rows.push(row("Marked no-show", formatStamp(a.skippedAt))); }
        if (a.cancelledAt) { rows.push(row("Cancelled", formatStamp(a.cancelledAt))); }
        if (a.autoExpired && a.noShowAt) { rows.push(row("Auto-marked no-show (date passed)", formatStamp(a.noShowAt))); }

        var html = rows.join("");

        // ----- actions -----
        var actions = [];

        if (Q.isActiveStatus(a.status) && !a.arrivedAt) {
            actions.push('<button type="button" data-act="arrive" data-id="' + esc(a.id) + '">Mark as arrived</button>');
        }

        var hasConsult = a.diagnosis || a.notes || a.advice || (a.prescription && a.prescription.length) || a.followUpDate;

        if (a.status === "completed") {
            if (a.diagnosis || (a.prescription && a.prescription.length)) {
                actions.push('<button type="button" data-act="rx" data-id="' + esc(a.id) + '">View / print prescription</button>');
            }
            actions.push('<button type="button" data-act="edit" data-id="' + esc(a.id) + '">' + (hasConsult ? "Edit notes &amp; prescription" : "Add notes &amp; prescription") + "</button>");
        }

        if (actions.length) {
            html += '<div class="drawer-actions">' + actions.join("") + "</div>";
        }

        // ----- this visit's consultation record -----
        if (hasConsult) {

            html += '<div class="drawer-section"><h4>Consultation</h4>';

            if (a.diagnosis) { html += row("Diagnosis", esc(a.diagnosis)); }
            if (a.followUpDate) { html += row("Follow-up", esc(Q.formatDateDisplay(a.followUpDate))); }

            if (a.notes) { html += '<p class="drawer-text"><b>Private notes</b>\n' + esc(a.notes) + "</p>"; }
            if (a.advice) { html += '<p class="drawer-text"><b>Advice</b>\n' + esc(a.advice) + "</p>"; }

            if (a.prescription && a.prescription.length) {
                html += '<table class="mini-table"><tr><th>Medicine</th><th>Dosage</th><th>Duration</th></tr>' +
                    a.prescription.map(function (r) {
                        return "<tr><td>" + esc(r.medicine) + "</td><td>" + esc(r.dosage || "—") + "</td><td>" + esc(r.duration || "—") + "</td></tr>";
                    }).join("") + "</table>";
            }

            html += "</div>";
        }

        // ----- patient's medical record (set by the patient) -----
        var med = medicalFor(a);

        html += '<div class="drawer-section"><h4>Medical record</h4>';

        if (med && (med.allergies || med.bloodGroup || med.height || med.weight)) {
            html += row("Allergies", esc(med.allergies || "Not recorded")) +
                row("Blood group", esc(med.bloodGroup || "Not recorded")) +
                row("Height", esc(med.height || "Not recorded")) +
                row("Weight", esc(med.weight || "Not recorded"));
        } else {
            html += '<p class="muted-line">Nothing recorded yet. Patients add this on their own page.</p>';
        }

        html += "</div>";

        // ----- past visits -----
        var past = Q.loadAppointments().filter(function (x) {
            return x.id !== a.id && x.status === "completed" && samePerson(x, a);
        }).sort(function (x, y) {
            return (y.completedAt || 0) - (x.completedAt || 0);
        }).slice(0, 10);

        html += '<div class="drawer-section"><h4>Past visits</h4>';

        if (past.length === 0) {
            html += '<p class="muted-line">No earlier completed visits.</p>';
        } else {
            html += past.map(function (x) {
                var hasRx = x.diagnosis || (x.prescription && x.prescription.length);
                return '<div class="visit"><div><strong>' + esc(x.diagnosis || x.reason || "Consultation") + "</strong><small>" +
                    esc(Q.formatDateDisplay(apptDate(x))) + " · " + esc(x.doctor) + "</small></div>" +
                    (hasRx ? '<button type="button" data-act="rx" data-id="' + esc(x.id) + '">Prescription</button>' : "") +
                    "</div>";
            }).join("");
        }

        html += "</div>";

        return html;
    }

    function openDrawer(id, opener) {

        var appointment = findAppointment(id);

        if (!appointment) {
            return;
        }

        drawerApptId = id;
        drawerBody.innerHTML = drawerHtml(appointment);

        if (opener !== "refresh") {
            lastFocused = opener || document.activeElement;
        }

        drawerOverlay.hidden = false;
        drawer.classList.add("open");
        drawer.setAttribute("aria-hidden", "false");

        if (opener !== "refresh") {
            drawerClose.focus();
        }
    }

    function refreshDrawer() {
        if (drawerApptId && drawer.classList.contains("open")) {
            openDrawer(drawerApptId, "refresh");
        }
    }

    function closeDrawer() {

        if (!drawer.classList.contains("open")) {
            return;
        }

        drawer.classList.remove("open");
        drawer.setAttribute("aria-hidden", "true");
        drawerOverlay.hidden = true;
        drawerApptId = null;

        if (lastFocused && lastFocused.focus) {
            lastFocused.focus();
        }
    }

    drawerClose.addEventListener("click", closeDrawer);
    drawerOverlay.addEventListener("click", closeDrawer);

    drawerBody.addEventListener("click", function (e) {

        var btn = e.target.closest("button[data-act]");

        if (!btn) {
            return;
        }

        var id = btn.getAttribute("data-id");
        var act = btn.getAttribute("data-act");
        var a = findAppointment(id);

        if (!a) {
            return;
        }

        if (act === "rx") { window.CureSyncRx.show(a); }
        if (act === "edit") { openConsult(id, "edit"); }
        if (act === "arrive") {
            Q.markArrived(id);
            renderAll();
            refreshDrawer();
        }
    });


    // ================= CONSULTATION NOTES + PRESCRIPTION =================

    var consultModal = $("consultModal");
    var consultForm = $("consultForm");
    var rxRows = $("rxRows");
    var consultCtx = null;   // { id, mode: "complete" | "edit" }

    function addRxRow(values) {

        values = values || {};

        var row = document.createElement("div");
        row.className = "rx-row";
        row.innerHTML =
            '<input class="rx-med" type="text" maxlength="80" placeholder="Medicine" aria-label="Medicine">' +
            '<input class="rx-dose" type="text" maxlength="60" placeholder="Dosage (e.g. 1-0-1 after food)" aria-label="Dosage">' +
            '<input class="rx-dur" type="text" maxlength="40" placeholder="Duration" aria-label="Duration">' +
            '<button type="button" class="rx-del" aria-label="Remove medicine">&times;</button>';

        row.querySelector(".rx-med").value = values.medicine || "";
        row.querySelector(".rx-dose").value = values.dosage || "";
        row.querySelector(".rx-dur").value = values.duration || "";

        rxRows.appendChild(row);
    }

    $("addRxRow").addEventListener("click", function () {
        addRxRow();
        rxRows.lastChild.querySelector(".rx-med").focus();
    });

    rxRows.addEventListener("click", function (e) {

        var del = e.target.closest(".rx-del");

        if (!del) {
            return;
        }

        del.parentNode.remove();

        if (!rxRows.children.length) {
            addRxRow();
        }
    });

    function openConsult(id, mode) {

        var a = findAppointment(id);

        if (!a) {
            return;
        }

        consultCtx = { id: id, mode: mode };

        $("consultTitle").textContent = mode === "complete" ? "Complete Consultation" : "Notes & Prescription";
        $("consultPatient").textContent = a.name + " · " + a.token + (a.reason ? " · " + a.reason : "");
        $("consultSave").textContent = mode === "complete" ? "Save & complete" : "Save changes";
        $("consultSavePrint").textContent = mode === "complete" ? "Save, complete & print" : "Save & print";

        $("cDiagnosis").value = a.diagnosis || "";
        $("cNotes").value = a.notes || "";
        $("cAdvice").value = a.advice || "";
        $("cFollowUp").value = a.followUpDate || "";
        $("cFollowUp").min = addDays(apptDate(a), 1);
        $("cError").textContent = "";

        rxRows.innerHTML = "";

        if (a.prescription && a.prescription.length) {
            a.prescription.forEach(addRxRow);
        } else {
            addRxRow();
        }

        openModal(consultModal, $("cDiagnosis"));
    }

    function readConsult() {

        var rows = [];
        var incomplete = false;

        rxRows.querySelectorAll(".rx-row").forEach(function (row) {

            var med = row.querySelector(".rx-med").value.trim();
            var dose = row.querySelector(".rx-dose").value.trim();
            var dur = row.querySelector(".rx-dur").value.trim();

            if (med) {
                rows.push({ medicine: med, dosage: dose, duration: dur });
            } else if (dose || dur) {
                incomplete = true;
            }
        });

        return {
            diagnosis: $("cDiagnosis").value.trim(),
            notes: $("cNotes").value.trim(),
            advice: $("cAdvice").value.trim(),
            followUpDate: $("cFollowUp").value,
            prescription: rows,
            _incomplete: incomplete
        };
    }

    function consultError(details, a) {

        if (!details.diagnosis) {
            return "Please enter a diagnosis.";
        }

        if (details._incomplete) {
            return "Add a medicine name for every row that has a dosage or duration.";
        }

        if (details.followUpDate) {

            if (details.followUpDate <= apptDate(a)) {
                return "The follow-up date must be after the visit date.";
            }

            var availability = Q.checkAvailability(a.doctor, details.followUpDate);

            if (!availability.ok) {
                return "Follow-up: " + availability.message;
            }
        }

        return "";
    }

    function submitConsult(andPrint) {

        if (!consultCtx) {
            return;
        }

        var a = findAppointment(consultCtx.id);

        if (!a) {
            closeModal(consultModal);
            return;
        }

        var details = readConsult();
        var problem = consultError(details, a);

        if (problem) {
            $("cError").textContent = problem;
            return;
        }

        var saved;

        if (consultCtx.mode === "complete") {

            var front = Q.getDoctorQueue(currentDoctorName)[0];

            if (!front || front.id !== consultCtx.id) {
                $("cError").textContent = "The queue changed while this form was open. Close it and try again.";
                return;
            }

            saved = Q.completeCurrent(currentDoctorName, details);

        } else {
            saved = Q.saveConsultation(consultCtx.id, details);
        }

        closeModal(consultModal);
        consultCtx = null;

        renderAll();
        refreshDrawer();

        if (andPrint && saved) {
            window.CureSyncRx.print(saved);
        }
    }

    // Clear a stale validation message as soon as the doctor edits anything.
    consultForm.addEventListener("input", function () {
        $("cError").textContent = "";
    });

    consultForm.addEventListener("submit", function (e) {
        e.preventDefault();
        submitConsult(false);
    });

    $("consultSavePrint").addEventListener("click", function () {
        submitConsult(true);
    });


    // ================= AVAILABILITY (working hours + days off) =================

    var availModal = $("availModal");
    var availRows = $("availRows");
    var availDraftOffs = [];

    var DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
    var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

    function renderOffChips() {

        $("availOffList").innerHTML = availDraftOffs.length === 0
            ? '<span class="muted-line">No days off added.</span>'
            : availDraftOffs.map(function (d) {
                return '<span class="chip">' + esc(Q.formatDateDisplay(d)) +
                    '<button type="button" data-date="' + esc(d) + '" aria-label="Remove ' + esc(d) + '">&times;</button></span>';
            }).join("");
    }

    function openAvailability() {

        var cfg = Q.getAvailability(currentDoctorName);
        var draft = cfg || Q.defaultAvailability();

        $("availTitle").textContent = "Availability — " + currentDoctorName;
        $("availStatus").textContent = cfg
            ? "Currently: " + Q.describeAvailability(currentDoctorName)
            : "Not set yet — patients can currently book any day and time.";

        availRows.innerHTML = DAY_ORDER.map(function (dow) {

            var d = draft.days[dow] || { on: false, start: "09:00", end: "17:00" };

            return `
                <div class="avail-row" data-dow="${dow}">
                    <label><input type="checkbox" class="av-on" ${d.on ? "checked" : ""}> ${DAY_NAMES[dow]}</label>
                    <input type="time" class="av-start" value="${esc(d.start)}" ${d.on ? "" : "disabled"} aria-label="${DAY_NAMES[dow]} start">
                    <span>to</span>
                    <input type="time" class="av-end" value="${esc(d.end)}" ${d.on ? "" : "disabled"} aria-label="${DAY_NAMES[dow]} end">
                </div>
            `;
        }).join("");

        availDraftOffs = (draft.daysOff || []).slice().sort();
        renderOffChips();

        $("availOffDate").value = "";
        $("availError").textContent = "";

        openModal(availModal, availRows.querySelector(".av-on"));
    }

    availRows.addEventListener("change", function (e) {

        if (!e.target.classList.contains("av-on")) {
            return;
        }

        var row = e.target.closest(".avail-row");

        row.querySelector(".av-start").disabled = !e.target.checked;
        row.querySelector(".av-end").disabled = !e.target.checked;
    });

    $("availAddOff").addEventListener("click", function () {

        var date = $("availOffDate").value;

        if (!date) {
            $("availError").textContent = "Pick a date to add.";
            return;
        }

        $("availError").textContent = "";

        if (availDraftOffs.indexOf(date) === -1) {
            availDraftOffs.push(date);
            availDraftOffs.sort();
        }

        $("availOffDate").value = "";
        renderOffChips();
    });

    $("availOffList").addEventListener("click", function (e) {

        var btn = e.target.closest("button[data-date]");

        if (!btn) {
            return;
        }

        availDraftOffs = availDraftOffs.filter(function (d) { return d !== btn.getAttribute("data-date"); });
        renderOffChips();
    });

    $("availForm").addEventListener("submit", function (e) {

        e.preventDefault();

        var days = {};
        var anyOn = false;
        var problem = "";

        availRows.querySelectorAll(".avail-row").forEach(function (row) {

            var dow = row.getAttribute("data-dow");
            var on = row.querySelector(".av-on").checked;
            var start = row.querySelector(".av-start").value;
            var end = row.querySelector(".av-end").value;

            if (on) {
                anyOn = true;
                if (!start || !end || start >= end) {
                    problem = DAY_NAMES[dow] + ": the end time must be after the start time.";
                }
            }

            days[dow] = { on: on, start: start || "09:00", end: end || "17:00" };
        });

        if (!problem && !anyOn) {
            problem = "Select at least one working day, or use “Remove restrictions”.";
        }

        if (problem) {
            $("availError").textContent = problem;
            return;
        }

        Q.saveAvailability(currentDoctorName, { days: days, daysOff: availDraftOffs });

        closeModal(availModal);
    });

    $("availClear").addEventListener("click", function () {

        if (!confirm("Remove all working-hour and day-off restrictions? Patients will be able to book any day and time.")) {
            return;
        }

        Q.saveAvailability(currentDoctorName, null);

        closeModal(availModal);
    });

    $("navAvailability").addEventListener("click", function (e) {
        e.preventDefault();
        openAvailability();
    });


    // ================= INSIGHTS =================
    // Average consultation time uses Start -> Completed timestamps.
    // The chart covers the 7 days ending on the selected date.

    function renderInsights() {

        var all = Q.getDoctorAppointments(currentDoctorName);

        // ----- average consultation time (all timed visits) -----
        var timed = all.filter(function (a) {
            return a.status === "completed" && a.startedAt && a.completedAt && a.completedAt >= a.startedAt;
        });

        if (timed.length) {
            var total = timed.reduce(function (sum, a) { return sum + (a.completedAt - a.startedAt); }, 0);
            $("insAvg").textContent = fmtDuration(total / timed.length);
            $("insAvgSub").textContent = "across " + timed.length + " timed visit" + (timed.length === 1 ? "" : "s");
        } else {
            $("insAvg").textContent = "—";
            $("insAvgSub").textContent = "Press Start Consultation to time visits";
        }

        // ----- the 7 days ending on the selected date -----
        var days = [];

        for (var i = 6; i >= 0; i--) {
            days.push(addDays(selectedDate, -i));
        }

        var stats = days.map(function (d) {

            var onDay = all.filter(function (a) { return apptDate(a) === d; });

            return {
                date: d,
                booked: onDay.filter(function (a) { return a.status !== "cancelled"; }).length,
                seen: onDay.filter(function (a) { return a.status === "completed"; }).length,
                cancelled: onDay.filter(function (a) { return a.status === "cancelled"; }).length
            };
        });

        var weekSeen = stats.reduce(function (s, d) { return s + d.seen; }, 0);
        var weekCancelled = stats.reduce(function (s, d) { return s + d.cancelled; }, 0);

        $("insDayLabel").textContent = "Patients seen · " + dateLabel();
        $("insDay").textContent = stats[stats.length - 1].seen;
        $("insWeek").textContent = weekSeen;
        $("insCancel").textContent = weekCancelled;

        var max = Math.max.apply(null, stats.map(function (d) { return d.booked; }).concat([1]));

        $("weekChart").innerHTML = stats.map(function (d) {

            var label = new Date(d.date + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric" });
            var bookedPct = Math.round(d.booked / max * 100);
            var seenPct = d.booked ? Math.round(d.seen / d.booked * 100) : 0;

            return `
                <div class="day-col${d.date === selectedDate ? " sel" : ""}"
                     title="${esc(label)}: ${d.seen} seen of ${d.booked} booked">
                    <span class="day-val">${d.seen}/${d.booked}</span>
                    <div class="bar-area">
                        <div class="bar-booked" style="height:${bookedPct}%">
                            <div class="bar-seen" style="height:${seenPct}%"></div>
                        </div>
                    </div>
                    <span class="day-name">${esc(label)}</span>
                </div>
            `;
        }).join("");

        $("weekChart").setAttribute("aria-label",
            "Patients seen out of booked, last 7 days: " + stats.map(function (d) {
                return d.date + " " + d.seen + " of " + d.booked;
            }).join("; "));
    }


    // ================= NOTIFICATIONS =================
    // Built from real appointment activity in the last 24 hours:
    // new bookings, patient check-ins and cancellations.

    var NOTIF_WINDOW = 24 * 60 * 60 * 1000;

    function seenKey() {
        return "doctorNotifSeen_" + Q.normalizeDoctorName(currentDoctorName);
    }

    function lastSeen() {
        return parseInt(CureSyncDB.getItem(seenKey()), 10) || 0;
    }

    function buildNotifications() {

        var cutoff = Date.now() - NOTIF_WINDOW;
        var events = [];

        Q.getDoctorAppointments(currentDoctorName).forEach(function (a) {

            var detail = (a.date ? Q.formatDateDisplay(a.date) + ", " : "") + Q.formatTime12h(a.time);

            if (a.createdAt >= cutoff) {
                events.push({ t: a.createdAt, icon: "fa-calendar-plus", text: "New booking: " + a.name + " (" + a.token + ")", sub: detail });
            }
            if (a.arrivedAt >= cutoff) {
                events.push({ t: a.arrivedAt, icon: "fa-person-walking-arrow-right", text: "Checked in: " + a.name + " (" + a.token + ")", sub: detail });
            }
            if (a.cancelledAt >= cutoff) {
                events.push({ t: a.cancelledAt, icon: "fa-ban", text: "Cancelled: " + a.name + " (" + a.token + ")", sub: detail });
            }
        });

        events.sort(function (a, b) { return b.t - a.t; });

        return events.slice(0, 15);
    }

    function renderBell() {

        var seen = lastSeen();

        var unread = buildNotifications().filter(function (n) { return n.t > seen; }).length;

        bellCount.textContent = unread > 9 ? "9+" : unread;
        bellCount.hidden = unread === 0;
    }

    function openNotifications() {

        var seen = lastSeen();
        var events = buildNotifications();

        notifPanel.innerHTML = '<div class="notif-title">Last 24 hours</div>' + (
            events.length === 0
                ? '<div class="notif-empty">No new activity.</div>'
                : events.map(function (n) {
                    return `
                        <div class="notif-item${n.t > seen ? " unread" : ""}">
                            <i class="fa-solid ${n.icon}"></i>
                            <div>
                                <strong>${esc(n.text)}</strong>
                                <small>${esc(n.sub)} · ${esc(formatStamp(n.t))}</small>
                            </div>
                        </div>
                    `;
                }).join("")
        );

        notifPanel.hidden = false;
        bellBtn.setAttribute("aria-expanded", "true");

        // Opening the panel marks everything as read.
        CureSyncDB.setItem(seenKey(), Date.now());
        renderBell();
    }

    function closeNotifications() {
        notifPanel.hidden = true;
        bellBtn.setAttribute("aria-expanded", "false");
    }

    bellBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (notifPanel.hidden) { openNotifications(); } else { closeNotifications(); }
    });

    document.addEventListener("click", function (e) {
        if (!notifPanel.hidden && !notifPanel.contains(e.target)) {
            closeNotifications();
        }
    });

    document.addEventListener("keydown", function (e) {

        if (e.key !== "Escape") {
            return;
        }

        // A form dialog closes first; the drawer / bell only if none is open.
        var openDialog = Array.prototype.filter.call(document.querySelectorAll(".modal"), function (m) { return !m.hidden; });

        if (openDialog.length) {
            openDialog.forEach(closeModal);
            return;
        }

        closeNotifications();
        closeDrawer();
    });


    // ================= DOCTOR INFORMATION =================

    function itemHtml(icon, item) {
        return `
            <div class="qualification">
                <i class="fa-solid ${icon}"></i>
                <div>
                    <strong>${esc(item.title)}</strong>
                    <small>${esc(item.where)}</small>
                    <small>${esc(item.years)}</small>
                </div>
            </div>
        `;
    }

    function emptyHtml(what) {
        return '<div class="no-appointments"><i class="fa-solid fa-user-doctor"></i><strong>Not provided yet</strong><span>' + what + ' haven\'t been added for this doctor.</span></div>';
    }

    function renderDoctorInfo() {

        var profile = profileFor(currentDoctorName);
        var list = $("doctorInfoList");
        var certs = $("doctorCertifications");

        $("doctorInfoSub").textContent =
            currentDoctorName + (profile ? " · " + profile.specialty : "");

        if (!profile) {
            list.innerHTML = '<div class="no-appointments"><i class="fa-solid fa-user-doctor"></i><strong>No profile details yet</strong><span>Add this doctor to DOCTOR_PROFILES in doctor.js.</span></div>';
            certs.innerHTML = "";
            return;
        }

        if (activeTab === "experience") {
            list.innerHTML = profile.experience.length
                ? profile.experience.map(function (x) { return itemHtml("fa-briefcase-medical", x); }).join("")
                : emptyHtml("Experience details");
            if (Number(profile.experienceYears) > 0) {
                list.innerHTML += itemHtml("fa-calendar-check", { title: Number(profile.experienceYears) + " years of experience", where: "Professional experience", years: "" });
            }
            certs.innerHTML = "";
        } else {
            list.innerHTML = profile.qualifications.length
                ? profile.qualifications.map(function (x) { return itemHtml("fa-graduation-cap", x); }).join("")
                : emptyHtml("Qualifications");
            if (profile.qualificationText) {
                list.innerHTML += itemHtml("fa-graduation-cap", { title: profile.qualificationText, where: "Doctor-provided qualification", years: "" });
            }
        }

        if (activeTab !== "experience") {
            certs.innerHTML = profile.certifications.length === 0 ? "" :
                "<strong>Certifications</strong>" +
                profile.certifications.map(function (c) {
                    return '<div><i class="fa-regular fa-circle-check"></i><span>' + esc(c) + "</span></div>";
                }).join("");
        }

        var editor = $("doctorProfileEditor");
        if (editor) {
            var canEdit = role === "doctor" || role === "admin";
            editor.hidden = !canEdit;
            if (canEdit) {
                editor.innerHTML = '<form id="doctorProfileEditForm" class="profile-edit-form">' +
                    '<h4>Update professional profile</h4>' +
                    '<label for="doctorQualificationInput">Qualification</label>' +
                    '<input id="doctorQualificationInput" maxlength="180" required value="' + esc(profile.qualificationText || "") + '" placeholder="e.g. MBBS, MD (Speciality)">' +
                    '<label for="doctorExperienceInput">Years of experience</label>' +
                    '<input id="doctorExperienceInput" type="number" min="0" max="70" step="1" required value="' + esc(profile.experienceYears || 0) + '">' +
                    '<button type="submit">Save profile</button><span id="doctorProfileSaveStatus" role="status"></span></form>';
                $("doctorProfileEditForm").addEventListener("submit", function (event) {
                    event.preventDefault();
                    var qualification = $("doctorQualificationInput").value.trim();
                    var years = Number($("doctorExperienceInput").value);
                    if (!qualification || !Number.isInteger(years) || years < 0 || years > 70) {
                        $("doctorProfileSaveStatus").textContent = "Enter a qualification and experience from 0 to 70 years."; return;
                    }
                    var all = {};
                    try { all = JSON.parse(CureSyncDB.getItem("hmsDoctorProfiles") || "{}") || {}; } catch (e) {}
                    var key = Q.normalizeDoctorName(currentDoctorName);
                    all[key] = Object.assign({}, all[key] || {}, { qualificationText: qualification, experienceYears: years, updatedAt: Date.now() });
                    CureSyncDB.setItem("hmsDoctorProfiles", JSON.stringify(all));
                    $("doctorProfileSaveStatus").textContent = "Saved successfully.";
                    renderDoctorInfo();
                });
            }
        }
    }

    document.querySelectorAll(".doctor-tabs .tab").forEach(function (tab) {

        tab.addEventListener("click", function () {

            activeTab = tab.getAttribute("data-tab");

            document.querySelectorAll(".doctor-tabs .tab").forEach(function (t) {
                var on = t === tab;
                t.classList.toggle("active", on);
                t.setAttribute("aria-selected", on ? "true" : "false");
            });

            renderDoctorInfo();
        });
    });


    // ================= CONTROLS =================

    // Date picker (defaults to today)
    dateFilter.value = selectedDate;

    dateFilter.addEventListener("change", function () {

        selectedDate = dateFilter.value || todayStr();
        showAllDates = false;

        renderAll();
    });

    // "View Full Schedule" toggles between one date and every date
    fullScheduleBtn.addEventListener("click", function () {

        showAllDates = !showAllDates;

        renderDoctorAppointments();
    });

    // Stat cards double as table filters
    document.querySelectorAll(".quick-action .action-card").forEach(function (card) {

        card.addEventListener("click", function (e) {

            e.preventDefault();

            var f = card.getAttribute("data-filter");

            statusFilter = (f === statusFilter) ? "all" : f;
            showAllDates = false;

            renderStats();
            renderDoctorAppointments();

            $("appointmentsSection").scrollIntoView({ behavior: "smooth", block: "start" });
        });
    });

    // Doctor picker (admin / receptionist only)
    if (!isDoctor) {

        doctorPicker.innerHTML = doctorNames.map(function (n) {
            return '<option value="' + esc(n) + '">' + esc(n) + "</option>";
        }).join("");

        doctorPicker.value = currentDoctorName;
        doctorPickerWrap.hidden = false;

        doctorPicker.addEventListener("change", function () {

            currentDoctorName = doctorPicker.value;
            writePick(currentDoctorName);
            statusFilter = "all";
            closeDrawer();

            renderAll();
        });
    }


    // ================= RENDER EVERYTHING =================

    function renderAll() {
        renderStats();
        renderCurrentAppointment();
        renderDoctorAppointments();
        renderInsights();
        renderDoctorInfo();
        renderBell();
    }

    renderAll();

    // Keep this tab in sync when appointments change in another tab
    // (patient books / cancels / reschedules, reception checks in).
    window.addEventListener("storage", function (e) {

        if (e.key === "appointments") {
            renderAll();
            refreshDrawer();
        }
    });

    // Notification badge also catches changes made in this same browser
    setInterval(renderBell, 30000);

})();
