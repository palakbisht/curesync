// =========================================================
// CureSync — Patient Page
// =========================================================
// All appointment data is read from / written to the shared
// CureSyncQueue data layer (queue.js), which is the single
// source of truth also used by doctor.html. Nothing about an
// appointment is ever hardcoded here — everything shown is
// derived from CureSyncDB via CureSyncQueue.

(function () {

    var Q = window.CureSyncQueue;


    // ================= ELEMENTS =================

    var bookAppointmentBtn = document.getElementById("bookAppointment");

    var appointmentModal = document.getElementById("appointmentModal");
    var appointmentModalTitle = document.getElementById("appointmentModalTitle");

    var appointmentForm = document.getElementById("appointmentForm");

    var patientName = document.getElementById("patientName");
    var patientAge = document.getElementById("patientAge");
    var appointmentDoctor = document.getElementById("appointmentDoctor");
    var appointmentDate = document.getElementById("appointmentDate");
    var appointmentTime = document.getElementById("appointmentTime");
    var appointmentReason = document.getElementById("appointmentReason");

    var appointmentError = document.getElementById("appointmentError");
    var appointmentSubmitBtn = document.getElementById("appointmentSubmitBtn");

    var closeAppointment = document.getElementById("closeAppointment");

    var scheduleCard = document.getElementById("scheduleCard");


    // The id of the appointment currently being edited through
    // "Reschedule". null means the form is in normal "book a new
    // appointment" mode.
    var editingAppointmentId = null;


    // ================= MODAL HELPERS =================

    function resetModalToBookingMode() {

        editingAppointmentId = null;

        if (appointmentModalTitle) {
            appointmentModalTitle.textContent = "Book Appointment";
        }

        if (appointmentSubmitBtn) {
            appointmentSubmitBtn.textContent = "Book Appointment";
        }
    }

    function closeModal() {

        appointmentModal.classList.remove("active");

        appointmentForm.reset();

        appointmentError.textContent = "";

        resetModalToBookingMode();
    }

    // Stops past dates being picked in the date picker (the submit
    // handler still validates, since typed dates bypass `min`).
    function applyDateMin() {
        if (appointmentDate) {
            appointmentDate.min = Q.todayStr();
        }
    }

    function openModalForBooking() {

        applyDateMin();

        resetModalToBookingMode();

        appointmentForm.reset();

        appointmentError.textContent = "";

        appointmentModal.classList.add("active");
    }

    function openModalForReschedule(appointment) {

        applyDateMin();

        editingAppointmentId = appointment.id;

        if (appointmentModalTitle) {
            appointmentModalTitle.textContent = "Reschedule Appointment";
        }

        if (appointmentSubmitBtn) {
            appointmentSubmitBtn.textContent = "Save Changes";
        }

        patientName.value = appointment.name;
        patientAge.value = appointment.age;
        appointmentDoctor.value = appointment.doctor;
        updateAvailHint();

        if (appointmentDate) {
            appointmentDate.value = appointment.date || "";
        }

        appointmentTime.value = appointment.time;
        appointmentReason.value = appointment.reason || "";

        appointmentError.textContent = "";

        appointmentModal.classList.add("active");
    }


    // ================= CLOSE MODAL =================

    closeAppointment.addEventListener("click", closeModal);

    // Click outside the box to close
    appointmentModal.addEventListener("click", function (e) {
        if (e.target === appointmentModal) {
            closeModal();
        }
    });

    // Escape key to close
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && appointmentModal.classList.contains("active")) {
            closeModal();
        }
    });


    // ================= DOCTORS =================

    var doctors = Q.DOCTORS.map(function (d) { return d.name; });

    for (var i = 0; i < doctors.length; i++) {

        appointmentDoctor.innerHTML += `
            <option value="${doctors[i]}">
                ${doctors[i]}
            </option>
        `;
    }


    // ================= DOCTOR HOURS HINT =================
    // Working hours / days off are set by each doctor on doctor.html.

    var availHint = document.getElementById("availHint");

    function updateAvailHint() {
        var text = appointmentDoctor.value ? Q.describeAvailability(appointmentDoctor.value) : "";
        availHint.textContent = text ? "Hours: " + text : "";
    }

    appointmentDoctor.addEventListener("change", updateAvailHint);
    appointmentForm.addEventListener("reset", function () { setTimeout(updateAvailHint, 0); });


    // ================= LOGGED-IN PATIENT HELPERS =================

    // Returns the logged-in account, or null if nobody is logged in.
    function getLoggedInPatient() {
        return Q.getLoggedInUser();
    }

    // The key that scopes appointments/progress to THIS logged-in
    // account only (never another patient's).
    function getMyPatientKey() {
        return Q.getPatientKey(getLoggedInPatient());
    }


    // ================= OPEN BOOKING =================

    bookAppointmentBtn.addEventListener("click", function (e) {

        e.preventDefault();

        var user = getLoggedInPatient();

        if (!user) {

            alert("Please login first to book an appointment.");

            return;
        }

        // A patient can only have ONE active appointment at a time —
        // if they already have one, point them at reschedule/cancel
        // instead of letting duplicate bookings pile up.
        var existing = Q.getPatientAppointment(getMyPatientKey());

        if (existing) {

            alert(
                "You already have an active appointment (" +
                existing.token +
                " with " + existing.doctor +
                "). Please reschedule or cancel it before booking a new one."
            );

            return;
        }

        openModalForBooking();
    });


    // ================= SUBMIT (BOOK or RESCHEDULE) =================

    appointmentForm.addEventListener("submit", function (e) {

        e.preventDefault();

        var user = getLoggedInPatient();

        if (!user) {

            alert("Please login first to book an appointment.");

            closeModal();

            return;
        }

        var name = patientName.value.trim();
        var age = patientAge.value.trim();
        var doctor = appointmentDoctor.value;
        var date = appointmentDate ? appointmentDate.value : "";
        var time = appointmentTime.value;
        var reason = appointmentReason.value.trim();


        // ================= CHECK EMPTY FIELDS =================

        if (
            name === "" ||
            age === "" ||
            doctor === "" ||
            date === "" ||
            time === "" ||
            reason === ""
        ) {

            appointmentError.textContent =
                "Please fill in all the fields.";

            return;
        }


        // ================= REJECT PAST DATES / TIMES =================

        var slotCheck = Q.validateSlot(date, time);

        if (!slotCheck.ok) {

            appointmentError.textContent = slotCheck.message;

            return;
        }


        // ================= CHECK DOUBLE BOOKING =================

        var appointments = Q.loadAppointments();

        var clash = appointments.some(function (appointment) {

            if (appointment.id === editingAppointmentId) {
                return false;
            }

            if (!Q.isActiveStatus(appointment.status)) {
                return false;
            }

            return (
                Q.normalizeDoctorName(appointment.doctor) ===
                    Q.normalizeDoctorName(doctor) &&
                (appointment.date || "") === date &&
                appointment.time === time
            );
        });

        if (clash) {

            appointmentError.textContent =
                doctor +
                " already has an appointment at " +
                time +
                ". Please choose another time.";

            return;
        }


        // ================= CHECK DOCTOR AVAILABILITY =================
        var availability = Q.checkAvailability(doctor, date, time);
        if (!availability.ok) {
            appointmentError.textContent = availability.message;
            return;
        }
        // ================= SAVE =================

        if (editingAppointmentId) {

            var updated = Q.updateAppointment(editingAppointmentId, {
                name: name,
                age: age,
                doctor: doctor,
                date: date,
                time: time,
                reason: reason
            });

            if (!updated) {
                appointmentError.textContent = "Couldn't save: that date and time is not available.";
                return;
            }

            alert("Appointment rescheduled successfully!");

        } else {

            var created = Q.createAppointment({
                name: name,
                age: age,
                doctor: doctor,
                date: date,
                time: time,
                reason: reason
            });

            if (!created) {
                appointmentError.textContent = "Couldn't book: that date and time has already passed.";
                return;
            }

            alert("Appointment booked successfully! Your token is " + created.token + ".");
        }

        closeModal();

        renderSchedule();
        renderAppointmentProgress();
    });


    // =========================================================
    // UPCOMING APPOINTMENT CARD (Schedule)
    // =========================================================
    // Shows the CURRENTLY LOGGED-IN patient's real, active
    // appointment — never another patient's, never a leftover
    // "booked" state once there's nothing actually booked.

    function renderSchedule() {

        if (!scheduleCard) {
            return;
        }

        var user = getLoggedInPatient();
        var key = user ? Q.getPatientKey(user) : null;
        var appointment = key ? Q.getPatientAppointment(key) : null;

        if (!appointment) {

            scheduleCard.innerHTML = `
                <i class="fa-solid fa-calendar-day"></i>
                <small>No upcoming appointment</small>
            `;

            return;
        }

        var statusLabel =
            appointment.status === "current"
                ? (appointment.startedAt ? "In Consultation" : "You're next")
                : "Upcoming";

        scheduleCard.innerHTML = `
            <strong>${appointment.doctor}</strong>

            <span class="token-badge">${appointment.token}</span>
            <div class="appointment-qr-panel">
                <div class="appointment-qr" id="appointmentQr" role="img" aria-label="Appointment QR code"></div>
                <div><strong>Reception check-in</strong><small>Show this QR at reception to verify your booking.</small></div>
            </div>

            <i class="fa-solid fa-calendar-day"></i>

            <small>
                ${appointment.date ? Q.formatDateDisplay(appointment.date) : "Date not set"}
            </small>

            <i class="fa-regular fa-clock"></i>

            <small>
                ${Q.formatTime12h(appointment.time)}
            </small>

            <small class="schedule-status">
                ${statusLabel}
            </small>

            <button type="button" id="rescheduleAppointmentBtn">
                Reschedule
            </button>

            <button type="button" id="cancelAppointmentBtn" class="danger-btn">
                Cancel
            </button>
        `;

        // QR carries the real booking token and appointment details. Reception's
        // scanner accepts the token directly through CureSyncQueue.markArrived().
        var qrNode = document.getElementById("appointmentQr");
        if (qrNode && window.QRCode) {
            qrNode.innerHTML = "";
            var qrPayload = ["CureSync appointment receipt", "Token: " + appointment.token,
                "Patient: " + (appointment.name || user.name), "Doctor: " + appointment.doctor,
                "Date: " + (appointment.date || ""), "Time: " + (appointment.time || ""),
                "Status: " + appointment.status, "Appointment ID: " + (appointment.id || "")].join("\n");
            new QRCode(qrNode, { text: qrPayload, width: 148, height: 148,
                colorDark: "#142b3b", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M });
        } else if (qrNode) {
            qrNode.textContent = "QR unavailable — refresh when internet is connected.";
        }

        var rescheduleBtn = document.getElementById("rescheduleAppointmentBtn");
        var cancelBtn = document.getElementById("cancelAppointmentBtn");

        if (rescheduleBtn) {

            rescheduleBtn.addEventListener("click", function () {
                openModalForReschedule(appointment);
            });
        }

        if (cancelBtn) {

            cancelBtn.addEventListener("click", function () {

                var sure = confirm("Are you sure you want to cancel this appointment?");

                if (!sure) {
                    return;
                }

                Q.cancelAppointment(appointment.id);

                renderSchedule();
                renderAppointmentProgress();
            });
        }
    }


    // =========================================================
    // APPOINTMENT PROGRESS BAR
    // =========================================================
    // Fully derived from the logged-in patient's real appointment
    // data — never a separately-tracked flag — so it can never show
    // "Appointment Booked" unless one is actually booked, and it
    // automatically resets on logout (no user -> no key -> default
    // state) and on cancel (status "cancelled" -> default state).
    //
    // progressStep meaning (index of the last COMPLETED step):
    //   -1 -> nothing booked / cancelled (all steps "Upcoming")
    //    0 -> appointment booked, waiting in queue
    //    1 -> appointment is the current consultation
    //    3 -> consultation completed (everything green)

    var progressSteps = [
        { id: "AppBooked", doneLabel: "Completed", activeLabel: "Booked" },
        { id: "InConsultation", doneLabel: "Completed", activeLabel: "In Progress" },
        { id: "FollowUp", doneLabel: "Completed", activeLabel: "In Progress" },
        { id: "ConsultationCompleted", doneLabel: "Completed", activeLabel: "In Progress" }
    ];

    function getProgressStep() {

        var user = getLoggedInPatient();

        if (!user) {
            return -1;
        }

        var key = Q.getPatientKey(user);

        if (!key) {
            return -1;
        }

        var appointment = Q.getPatientLatestAppointment(key);

        if (!appointment) {
            return -1;
        }

        if (appointment.status === "waiting") {
            return 0;
        }

        if (appointment.status === "current") {
            // "current" = called to the front; the consultation only counts
            // as started once the doctor presses Start Consultation.
            return appointment.startedAt ? 1 : 0;
        }

        if (appointment.status === "completed") {
            return 3;
        }

        // "cancelled" (or anything unexpected) -> default state
        return -1;
    }

    function renderAppointmentProgress() {

        var current = getProgressStep();

        progressSteps.forEach(function (step, index) {

            var el = document.getElementById(step.id);

            if (!el) {
                return;
            }

            var statusEl = el.querySelector("small");

            el.classList.remove("completed", "active", "upcoming");

            if (index <= current) {

                el.classList.add("completed");

                if (statusEl) {
                    statusEl.textContent = step.doneLabel;
                }

            } else if (index === current + 1) {

                el.classList.add("active");

                if (statusEl) {
                    statusEl.textContent = step.activeLabel;
                }

            } else {

                el.classList.add("upcoming");

                if (statusEl) {
                    statusEl.textContent = "Upcoming";
                }
            }
        });

        applyFollowUp();
    }


    // Follow-up step: shows the date the doctor asked the patient to come back.
    function applyFollowUp() {
        var el = document.getElementById("FollowUp");
        var statusEl = el && el.querySelector("small");
        var user = getLoggedInPatient();
        var key = user ? Q.getPatientKey(user) : null;
        var latest = key ? Q.getPatientLatestAppointment(key) : null;
        if (!statusEl || !latest || latest.status !== "completed") {
            return;
        }
        statusEl.textContent = latest.followUpDate
            ? "On " + Q.formatDateDisplay(latest.followUpDate)
            : "Not needed";
    }
    // ================= INITIAL RENDER =================

    renderSchedule();
    renderAppointmentProgress();

    // Keep this tab in sync if the appointment data changes in
    // another tab (e.g. the doctor completes the appointment on
    // doctor.html open in a second tab).
    window.addEventListener("storage", function (e) {

        if (e.key === "appointments") {
            renderSchedule();
            renderAppointmentProgress();
        }
    });


    // =========================================================
    // MEDICAL RECORDS — EDIT / SAVE
    // =========================================================

    // Saved per patient account (so one patient's record is never shown to,
    // or edited by, another). The doctor page reads the same key.
    var medicalFields = ["allergies", "bloodGroup", "height", "weight"];
    var NOT_RECORDED = "Not recorded";
    var editMedicalBtn = document.getElementById("editMedicalBtn");
    var isEditingMedical = false;
    function medicalKey() {
        var k = getMyPatientKey();
        return k ? "medicalRecords_" + k : null;
    }
    function loadMedicalRecords() {
        var key = medicalKey();
        var saved = null;
        if (key) {
            try { saved = JSON.parse(CureSyncDB.getItem(key)); } catch (e) { saved = null; }
        }
        medicalFields.forEach(function (field) {
            var el = document.getElementById(field + "Value");
            if (el) {
                el.textContent = (saved && saved[field]) ? saved[field] : NOT_RECORDED;
            }
        });
    }
    loadMedicalRecords();
    if (editMedicalBtn) {
        editMedicalBtn.addEventListener("click", function () {
            isEditingMedical = !isEditingMedical;
            if (isEditingMedical) {
                medicalFields.forEach(function (field) {
                    var el = document.getElementById(field + "Value");
                    if (!el) {
                        return;
                    }
                    var currentValue = el.textContent.trim();
                    el.setAttribute("data-original", currentValue);
                    el.classList.add("editing");
                    el.innerHTML = '<input type="text" class="medical-edit-input" id="' + field + 'Input" placeholder="' + NOT_RECORDED + '">';
                    document.getElementById(field + "Input").value =
                        currentValue === NOT_RECORDED ? "" : currentValue;
                });
                editMedicalBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save';
                editMedicalBtn.classList.add("saving");
            } else {
                var updated = {};
                medicalFields.forEach(function (field) {
                    var el = document.getElementById(field + "Value");
                    if (!el) {
                        return;
                    }
                    var input = document.getElementById(field + "Input");
                    var newValue = input ? input.value.trim() : "";
                    el.classList.remove("editing");
                    el.textContent = newValue || NOT_RECORDED;
                    if (newValue) {
                        updated[field] = newValue;
                    }
                });
                var key = medicalKey();
                if (key) {
                    CureSyncDB.setItem(key, JSON.stringify(updated));
                }
                editMedicalBtn.innerHTML = '<i class="fa-solid fa-pen"></i> Edit';
                editMedicalBtn.classList.remove("saving");
            }
        });
    }
    // =========================================================
    // PRESCRIPTIONS (written by the doctor when completing a visit)
    // =========================================================
    var rxList = document.getElementById("rxList");
    var viewAllRx = document.getElementById("viewAllRx");
    var myRxCard = document.getElementById("myPrescriptionCard");
    var showAllRx = false;
    function escHtml(v) {
        return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }
    function myPrescriptions() {
        var key = getMyPatientKey();
        if (!key) {
            return [];
        }
        return Q.loadAppointments().filter(function (a) {
            return a.patientKey === key && a.status === "completed" &&
                (a.diagnosis || (a.prescription && a.prescription.length));
        }).sort(function (a, b) {
            return (b.completedAt || 0) - (a.completedAt || 0);
        });
    }
    function renderPrescriptions() {
        if (!rxList) {
            return;
        }
        var all = myPrescriptions();
        var shown = showAllRx ? all : all.slice(0, 3);
        if (viewAllRx) {
            viewAllRx.style.display = all.length > 3 ? "" : "none";
            viewAllRx.textContent = showAllRx ? "Show less" : "View All";
        }
        if (all.length === 0) {
            rxList.innerHTML = '<p class="rx-empty">No prescriptions yet. They appear here after a doctor completes your visit.</p>';
            return;
        }
        rxList.innerHTML = shown.map(function (a) {
            var meds = (a.prescription || []).length;
            return '<button type="button" class="rx-item" data-id="' + escHtml(a.id) + '">' +
                '<strong>' + escHtml(a.diagnosis || "Consultation") + '</strong>' +
                '<small>' + escHtml(a.doctor) + ' · ' + escHtml(a.date ? Q.formatDateDisplay(a.date) : "") +
                ' · ' + meds + ' medicine' + (meds === 1 ? "" : "s") +
                (a.followUpDate ? ' · follow-up ' + escHtml(Q.formatDateDisplay(a.followUpDate)) : "") + '</small>' +
                '<span>View</span></button>';
        }).join("");
    }
    if (rxList) {
        rxList.addEventListener("click", function (e) {
            var btn = e.target.closest(".rx-item");
            if (!btn) {
                return;
            }
            var found = Q.loadAppointments().filter(function (a) { return a.id === btn.getAttribute("data-id"); })[0];
            if (found) {
                window.CureSyncRx.show(found);
            }
        });
    }
    if (viewAllRx) {
        viewAllRx.addEventListener("click", function (e) {
            e.preventDefault();
            showAllRx = !showAllRx;
            renderPrescriptions();
        });
    }
    if (myRxCard) {
        myRxCard.addEventListener("click", function (e) {
            e.preventDefault();
            var all = myPrescriptions();
            if (all.length) {
                window.CureSyncRx.show(all[0]);
            } else if (rxList) {
                rxList.scrollIntoView({ behavior: "smooth", block: "center" });
            }
        });
    }
    renderPrescriptions();
    window.addEventListener("storage", function (e) {
        if (e.key === "appointments") {
            renderPrescriptions();
        }
    });
})();
