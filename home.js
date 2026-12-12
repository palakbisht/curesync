(function () {
    var Q = window.CureSyncQueue;
    var $ = function (id) { return document.getElementById(id); };

    // ---------- Demo staff accounts (front-end only) ----------
    var DOCTORS = Q.DOCTORS; // shared directory (queue.js)
    var DOCTOR_PASSWORD = "doctor123";
    var RECEPTION = { username: "reception", password: "desk123" };
    var ADMIN = { username: "admin", password: "admin123" };

    // ---------- Already logged in? ----------
    var user = Q.getLoggedInUser();
    if (user) {
        $("staffBtn").classList.add("hidden");
        $("patientBtn").classList.add("hidden");
        $("goDash").classList.remove("hidden");
        $("goDash").onclick = function () {
            location.href = user.role === "doctor" ? "doctor.html" : user.role === "patient" ? "patient.html" : "dashboard.html";
        };
    }

    // ---------- Returning patient: name + mobile number ----------
    function digits(v) { return String(v || "").replace(/\D/g, "").slice(-10); }
    $("patientBtn").onclick = function () { $("patientOverlay").classList.add("active"); $("pName").focus(); };
    function closePatient() { $("patientOverlay").classList.remove("active"); $("patientForm").reset(); $("patientErr").textContent = ""; }
    $("closePatient").onclick = closePatient;
    $("patientOverlay").addEventListener("click", function (e) { if (e.target === this) closePatient(); });
    $("patientForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var name = $("pName").value.trim().toLowerCase(), phone = digits($("pPhone").value);
        if (!name || phone.length < 10) { $("patientErr").textContent = "Enter your full name and 10-digit mobile number."; return; }
        var match = Q.loadAppointments().filter(function (a) {
            return digits(a.phone) === phone &&
                (String(a.name || "").trim().toLowerCase() === name || String(a.patientUsername || "").trim().toLowerCase() === name);
        })[0];
        if (!match) { $("patientErr").textContent = "No booking found for that name and number. Check them, or book a new appointment."; return; }
        var cur = Q.getLoggedInUser();
        if (cur && cur.role !== "patient") { $("patientErr").textContent = "You are logged in as " + cur.role + ". Log out first."; return; }
        // same name the booking was saved under, so patient.html finds this patient's records
        sessionStorage.setItem("loggedInUser", JSON.stringify({ name: match.patientUsername || match.name, role: "patient" }));
        location.href = "patient.html";
    });

    // ---------- Booking form ----------
    var specs = [];
    DOCTORS.forEach(function (d) { if (specs.indexOf(d.spec) < 0) specs.push(d.spec); });
    $("spec").innerHTML = '<option value="">Select speciality</option>' +
        specs.map(function (s) { return "<option>" + s + "</option>"; }).join("");

    $("spec").onchange = function () {
        var list = DOCTORS.filter(function (d) { return d.spec === $("spec").value; });
        $("doctor").innerHTML = list.length
            ? '<option value="">Select doctor</option>' + list.map(function (d) { return "<option>" + d.name + "</option>"; }).join("")
            : '<option value="">Select speciality first</option>';
    };

    var todayStr = Q.todayStr(); // local date (toISOString is UTC and is off by a day in IST mornings)
    $("date").min = todayStr;

    function setErr(k, m) { var e = document.querySelector('[data-for="' + k + '"]'); if (e) e.textContent = m || ""; }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

    $("bookForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var keys = ["name", "phone", "age", "gender", "spec", "doctor", "date", "time", "reason"], v = {}, bad = false, first = null;
        keys.forEach(function (k) { v[k] = $(k).value.trim(); setErr(k, ""); });
        function fail(k, m) { setErr(k, m); bad = true; if (!first) first = k; }
        if (!v.name) fail("name", "Enter your full name.");
        if (!/^[6-9]\d{9}$/.test(v.phone.replace(/[\s-]/g, ""))) fail("phone", "Enter a valid 10-digit mobile number.");
        if (!v.age || +v.age < 1 || +v.age > 120) fail("age", "Enter an age between 1 and 120.");
        if (!v.gender) fail("gender", "Select a gender.");
        if (!v.spec) fail("spec", "Select a speciality.");
        if (!v.doctor) fail("doctor", "Select a doctor.");
        if (!v.date) fail("date", "Pick a date."); else if (v.date < todayStr) fail("date", "Pick today or a later date.");
        if (!v.time) fail("time", "Pick a time.");
        if (v.date && v.time && !Q.validateSlot(v.date, v.time).ok) { fail(v.date < todayStr ? "date" : "time", v.date < todayStr ? "Pick today or a later date." : "That time has already passed today. Pick a later time."); }
        if (!bad) {
            var clash = Q.loadAppointments().some(function (a) {
                return Q.isActiveStatus(a.status) && a.doctor.toLowerCase() === v.doctor.toLowerCase() &&
                    a.date === v.date && a.time === v.time;
            });
            if (clash) { fail("time", v.doctor + " is booked at that time. Choose another time."); }
            else {
                var av = Q.checkAvailability(v.doctor, v.date, v.time);
                if (!av.ok) { fail("time", av.message); }
            }
        }
        if (bad) { $(first).focus(); return; }

        // Staff must log out first, otherwise the booking would be tied to their account.
        var cur = Q.getLoggedInUser();
        if (cur && cur.role !== "patient") {
            setErr("name", "You are logged in as " + cur.role + ". Log out to book as a patient.");
            $("name").focus();
            return;
        }

        // The patient is signed in under the name they typed, exactly like the
        // original patient login, so patient.html shows THEIR appointment.
        sessionStorage.setItem("loggedInUser", JSON.stringify({ name: v.name, role: "patient" }));

        var appt = Q.createAppointment({ name: v.name, age: v.age, doctor: v.doctor, date: v.date, time: v.time });
        if (!appt) { setErr("date", "That date and time has already passed. Pick a future slot."); $("date").focus(); return; }

        // keep the extra info the patient entered
        var list = Q.loadAppointments();
        list.forEach(function (a) {
            if (a.id === appt.id) { a.phone = v.phone; a.gender = v.gender; a.reason = v.reason; a.speciality = v.spec; }
        });
        Q.saveAppointments(list);

        location.href = "patient.html";
    });
    $("again").onclick = function () {
        $("bookForm").reset();
        $("doctor").innerHTML = '<option value="">Select speciality first</option>';
        $("done").classList.add("hidden"); $("formWrap").classList.remove("hidden"); $("name").focus();
    };

    // ---------- Staff login ----------
    var role = "doctor";
    $("docName").innerHTML = DOCTORS.map(function (d) { return "<option>" + d.name + "</option>"; }).join("");

    function setRole(r) {
        role = r;
        document.querySelectorAll(".tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.role === r); });
        $("docField").classList.toggle("hidden", r !== "doctor");
        $("recField").classList.toggle("hidden", r !== "receptionist" && r !== "admin");
        $("hint").textContent = r === "doctor" ? "Demo password: " + DOCTOR_PASSWORD : r === "admin" ? "Demo login: " + ADMIN.username + " / " + ADMIN.password : "Demo login: " + RECEPTION.username + " / " + RECEPTION.password;
        $("loginErr").textContent = "";
    }
    document.querySelectorAll(".tabs button").forEach(function (b) { b.onclick = function () { setRole(b.dataset.role); }; });
    setRole("doctor");

    function open() { $("loginOverlay").classList.add("active"); $("pass").focus(); }
    function close() { $("loginOverlay").classList.remove("active"); $("loginForm").reset(); $("loginErr").textContent = ""; }
    $("staffBtn").onclick = open;
    $("closeLogin").onclick = close;
    $("loginOverlay").addEventListener("click", function (e) { if (e.target === this) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    $("eye").onclick = function () {
        var show = $("pass").type === "password";
        $("pass").type = show ? "text" : "password";
        this.className = "fa-solid " + (show ? "fa-eye-slash" : "fa-eye");
    };

    $("loginForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var pass = $("pass").value, name, ok;
        if (role === "doctor") { name = $("docName").value; ok = pass === DOCTOR_PASSWORD; }
        else {
            name = $("recName").value.trim();
            var cred = role === "admin" ? ADMIN : RECEPTION;
            ok = name.toLowerCase() === cred.username && pass === cred.password;
        }
        if (!ok) { $("loginErr").textContent = "Wrong username or password. Please try again."; return; }
        sessionStorage.setItem("loggedInUser", JSON.stringify({ name: name, role: role }));
        location.href = role === "doctor" ? "doctor.html" : "dashboard.html";
    });
document.querySelectorAll("button.sc").forEach(function(c){c.onclick=function(){
  if(c.dataset.spec){$("spec").value=c.dataset.spec;$("spec").onchange();}
  $("book").scrollIntoView({behavior:"smooth"});
};});
document.querySelectorAll("button.dc").forEach(function(c){c.onclick=function(){
  $("spec").value=c.dataset.spec;$("spec").onchange();$("doctor").value=c.dataset.doc;
  $("book").scrollIntoView({behavior:"smooth"});
};});

// ---------- Quick time picks ----------
["09:00","10:00","11:00","12:00","14:00","15:00","16:00","17:00"].forEach(function (t) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = Q.formatTime12h(t);
    b.onclick = function () {
        $("time").value = t;
        document.querySelectorAll("#chips button").forEach(function (x) { x.classList.toggle("on", x === b); });
    };
    $("chips").appendChild(b);
});

// ---------- Track your token ----------
$("trkForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var code = $("trkIn").value.trim().toUpperCase(), out = $("trkOut");
    var hits = Q.loadAppointments().filter(function (a) { return (a.token || "").toUpperCase() === code; });
    if (!code) { out.innerHTML = '<div class="tr"><p>Enter your token, for example A-028.</p></div>'; return; }
    if (!hits.length) { out.innerHTML = '<div class="tr"><p>No appointment found for <b style="font-size:15px">' + esc(code) + '</b>. Check the token on your patient page.</p></div>'; return; }
    out.innerHTML = hits.map(function (a) {
        var st = a.status || "waiting", label, cls = "", note;
        if (st === "current") { label = "In consultation"; cls = "cur"; note = "It is your turn. Please go to the doctor."; }
        else if (st === "waiting") {
            var ahead = Q.getDoctorQueue(a.doctor).findIndex(function (x) { return x.id === a.id; });
            label = "Waiting"; note = (ahead > 0 ? ahead + " patient" + (ahead === 1 ? "" : "s") + " ahead of you. Estimated wait: about " + (ahead * 10) + " minutes." : "You are next.");
        }
        else if (st === "completed") { label = "Completed"; note = "This visit is finished."; }
        else if (st === "no-show") { label = "Missed"; cls = "bad"; note = "This appointment date has passed and the visit was not completed. Please book a new appointment."; }
        else { label = "Cancelled"; cls = "bad"; note = "This appointment was cancelled."; }
        return '<div class="tr"><span class="st ' + cls + '">' + label + '</span><b>' + esc(a.token) + '</b><p>' + esc(a.doctor) + ' · ' + esc(Q.formatDateDisplay(a.date)) + ' · ' + Q.formatTime12h(a.time) + '</p><p>' + note + '</p></div>';
    }).join("");
});

// ---------- Language toggle (English / Hindi) ----------
var HI = {"n1": "सेवाएँ", "n2": "कैसे काम करता है", "n3": "डॉक्टर", "n4": "टोकन ट्रैक करें", "h1a": "सबके लिए स्वास्थ्य", "h1b": "आज। कल। हमेशा", "hp": "अपना डॉक्टर चुनें, समय बुक करें और एक मिनट में क्यू टोकन पाएँ। कागज़ी फ़ॉर्म नहीं, भीड़ में इंतज़ार नहीं।", "c1": "अपॉइंटमेंट बुक करें", "c2": "मेरा टोकन देखें", "sH": "आज हम आपकी कैसे मदद करें?", "sL": "सेवा चुनें, फ़ॉर्म हम भर देंगे।", "wH": "यह कैसे काम करता है", "wL": "बुकिंग से परामर्श तक तीन आसान कदम।", "dH": "हमारे डॉक्टर", "dL": "बुकिंग शुरू करने के लिए डॉक्टर पर टैप करें।", "tH": "अपना टोकन ट्रैक करें", "tL": "क्यू में अपनी जगह देखने के लिए टोकन डालें।", "bH": "अपनी अपॉइंटमेंट बुक करें", "bL": "* वाले खाने ज़रूरी हैं।"};
var lang = "en";
document.querySelectorAll("[data-i18n]").forEach(function (el) { el.setAttribute("data-en", el.innerHTML); });
$("langBtn").onclick = function () {
    lang = lang === "en" ? "hi" : "en";
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
        el.innerHTML = lang === "hi" ? HI[el.getAttribute("data-i18n")] : el.getAttribute("data-en");
    });
    this.textContent = lang === "hi" ? "English" : "हिन्दी";
};

// ---------- Symptom helper (simple keyword guide, not a diagnosis) ----------
var RULES = [
    { spec: "Cardiology", doc: "Dr. Ananya Sharma", words: ["heart", "palpitation", "blood pressure", " bp", "cholesterol", "chest"] },
    { spec: "Orthopaedics", doc: "Dr. Rahul Mehta", words: ["knee", "joint", "back pain", "bone", "fracture", "shoulder", "neck", "sprain", "hip", "ankle", "arthritis"] },
    { spec: "Paediatrics", doc: "Dr. Priya Kapoor", words: ["child", "baby", "infant", "toddler", "my son", "my daughter", "kid", "vaccin"] }
];
var URGENT = ["chest pain", "can't breathe", "cannot breathe", "difficulty breathing", "short of breath", "unconscious", "fainted", "severe bleeding", "stroke", "seizure", "heart attack", "overdose", "suicid"];

$("symForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = " " + $("symIn").value.toLowerCase().trim(), out = $("symOut");
    if (text.trim() === "") { out.innerHTML = '<div class="tr"><p>Type a few words about how you feel, for example: knee pain.</p></div>'; return; }

    if (URGENT.some(function (w) { return text.indexOf(w) > -1; })) {
        out.innerHTML = '<div class="tr warn"><b>This may be an emergency</b><p>Do not wait for an online booking. Call <a href="tel:112"><strong>112</strong></a> now or go to the nearest emergency department.</p></div>';
        return;
    }

    var best = null, bestScore = 0;
    RULES.forEach(function (r) {
        var s = r.words.filter(function (w) { return text.indexOf(w) > -1; }).length;
        if (s > bestScore) { best = r; bestScore = s; }
    });

    if (!best) {
        out.innerHTML = '<div class="tr"><b>Health Checkup</b><p>We could not match this to one speciality. A general health checkup is a good place to start.</p><p class="note">This is a simple guide, not a medical diagnosis.</p><button class="btn" id="symBook" type="button">Start booking</button></div>';
        $("symBook").onclick = function () { $("spec").value = ""; $("book").scrollIntoView({ behavior: "smooth" }); };
        return;
    }
    out.innerHTML = '<div class="tr"><b>' + best.spec + '</b><p>This sounds like something ' + best.doc + ' can help with.</p><p class="note">This is a simple guide, not a medical diagnosis.</p><button class="btn" id="symBook" type="button">Book with ' + best.doc + '</button></div>';
    $("symBook").onclick = function () {
        $("spec").value = best.spec; $("spec").onchange(); $("doctor").value = best.doc;
        $("book").scrollIntoView({ behavior: "smooth" });
    };
});
})();
