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

    function setErr(k, m) { var e = document.querySelector('[data-for="' + k + '"]'); if (e) e.textContent = (lang === "hi" ? ({"Enter your full name.":"अपना पूरा नाम दर्ज करें।","Enter a valid 10-digit mobile number.":"मान्य 10 अंकों का मोबाइल नंबर दर्ज करें।","Enter an age between 1 and 120.":"1 से 120 के बीच आयु दर्ज करें।","Select a gender.":"लिंग चुनें।","Select a speciality.":"विशेषज्ञता चुनें।","Select a doctor.":"डॉक्टर चुनें।","Pick a date.":"तारीख चुनें।","Pick today or a later date.":"आज या उसके बाद की तारीख चुनें।","Pick a time.":"समय चुनें।","That time has already passed today. Pick a later time.":"यह समय आज बीत चुका है। बाद का समय चुनें।"}[m] || m) : m) || ""; }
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

// ---------- Complete landing-page language toggle (English / Hindi) ----------
var HI = {
  "n1":"सेवाएँ", "n2":"कैसे काम करता है", "n3":"डॉक्टर", "n4":"टोकन ट्रैक करें", "n5":"हमारे बारे में", "n6":"सुविधाएँ", "n7":"संपर्क",
  "aboutTitle":"आपकी देखभाल, बेहतर समन्वय के साथ", "aboutLead":"CureSync अपॉइंटमेंट, देखभाल टीम, मरीज़ों की क्यू और बिलिंग को एक स्पष्ट अनुभव में जोड़ता है।",
  "aboutOne":"समन्वित देखभाल", "aboutOneText":"अपॉइंटमेंट और मरीज़ की जानकारी पूरी देखभाल यात्रा में व्यवस्थित रहती है।", "aboutTwo":"स्पष्ट जानकारी", "aboutTwoText":"मरीज़ अपना क्यू टोकन देख सकते हैं और टीम लाइव विज़िट स्थिति देख सकती है।", "aboutThree":"पारदर्शी बिलिंग", "aboutThreeText":"परामर्श और बेड शुल्क दर्ज की गई विज़िट जानकारी से गणना किए जाते हैं।",
  "facilityTitle":"अस्पताल सेवाएँ, बेहतर समन्वय के साथ", "facilityLead":"मरीज़ों की देखभाल में सहायक सेवाओं और कार्यप्रवाह का एक समन्वित दृश्य।",
  "facilityOne":"ओपीडी परामर्श", "facilityOneText":"डॉक्टर अपॉइंटमेंट और विज़िट क्यू।", "facilityTwo":"इनपेशेंट बेड", "facilityTwoText":"वार्ड आवंटन, भर्ती और डिस्चार्ज ट्रैकिंग।", "facilityThree":"बिलिंग सहायता", "facilityThreeText":"परामर्श, बेड और अतिरिक्त शुल्क का रिकॉर्ड।", "facilityFour":"वेटिंग रूम अपडेट", "facilityFourText":"मरीज़ों के लिए साझा लाइव टोकन डिस्प्ले।",
  "contactTitle":"हम सहायता के लिए उपलब्ध हैं", "contactLead":"अपॉइंटमेंट और सामान्य जानकारी के लिए ऑनलाइन बुकिंग फ़ॉर्म का उपयोग करें या अस्पताल के रिसेप्शन पर जाएँ।", "contactBook":"अपॉइंटमेंट बुक करें", "contactEmergency":"आपातकाल: 112 पर कॉल करें", "contactNote":"प्रकाशित करने से पहले अस्पताल का सत्यापित पता और रिसेप्शन नंबर यहाँ जोड़ें।",
  "h1a":"सबके लिए स्वास्थ्य", "h1b":"आज। कल। हमेशा", "hp":"अपना डॉक्टर चुनें, समय बुक करें और एक मिनट में क्यू टोकन पाएँ। कागज़ी फ़ॉर्म नहीं, भीड़ में इंतज़ार नहीं।",
  "c1":"अपॉइंटमेंट बुक करें", "c2":"मेरा टोकन देखें", "sH":"आज हम आपकी कैसे मदद करें?", "sL":"सेवा चुनें, फ़ॉर्म हम भर देंगे।",
  "wH":"यह कैसे काम करता है", "wL":"बुकिंग से परामर्श तक तीन आसान कदम।", "dH":"हमारे डॉक्टर", "dL":"बुकिंग शुरू करने के लिए डॉक्टर पर टैप करें।",
  "tH":"अपना टोकन ट्रैक करें", "tL":"क्यू में अपनी जगह देखने के लिए टोकन डालें।", "bH":"अपनी अपॉइंटमेंट बुक करें", "bL":"* वाले खाने ज़रूरी हैं।"
};
var HI_TEXT = {
  "Services":"सेवाएँ", "About":"हमारे बारे में", "Facilities":"सुविधाएँ", "Contact":"संपर्क", "How it works":"कैसे काम करता है", "Doctors":"डॉक्टर", "Track token":"टोकन ट्रैक करें",
  "Care, coordinated around you":"आपकी देखभाल, बेहतर समन्वय के साथ", "CureSync brings appointments, care teams, patient queues and billing into one clear experience.":"CureSync अपॉइंटमेंट, देखभाल टीम, मरीज़ों की क्यू और बिलिंग को एक स्पष्ट अनुभव में जोड़ता है।", "Connected care":"समन्वित देखभाल", "Appointment and patient information stays organized across the care journey.":"अपॉइंटमेंट और मरीज़ की जानकारी पूरी देखभाल यात्रा में व्यवस्थित रहती है।", "Clear communication":"स्पष्ट जानकारी", "Patients can follow their queue token while teams see the live visit status.":"मरीज़ अपना क्यू टोकन देख सकते हैं और टीम लाइव विज़िट स्थिति देख सकती है।", "Transparent billing":"पारदर्शी बिलिंग", "Consultation and inpatient bed charges are calculated from recorded visit details.":"परामर्श और बेड शुल्क दर्ज की गई विज़िट जानकारी से गणना किए जाते हैं।", "Hospital services, better connected":"अस्पताल सेवाएँ, बेहतर समन्वय के साथ", "A coordinated view of the services and workflows that support patient care.":"मरीज़ों की देखभाल में सहायक सेवाओं और कार्यप्रवाह का एक समन्वित दृश्य।", "Outpatient consultations":"ओपीडी परामर्श", "Doctor appointments and visit queues.":"डॉक्टर अपॉइंटमेंट और विज़िट क्यू।", "Inpatient beds":"इनपेशेंट बेड", "Ward allocation, admission and discharge tracking.":"वार्ड आवंटन, भर्ती और डिस्चार्ज ट्रैकिंग।", "Billing support":"बिलिंग सहायता", "Consultation, bed and additional charge records.":"परामर्श, बेड और अतिरिक्त शुल्क का रिकॉर्ड।", "Waiting-room updates":"वेटिंग रूम अपडेट", "A shared live token display for patients.":"मरीज़ों के लिए साझा लाइव टोकन डिस्प्ले।", "We're here to help":"हम सहायता के लिए उपलब्ध हैं", "For appointments and general enquiries, use the online booking form or visit the hospital reception desk.":"अपॉइंटमेंट और सामान्य जानकारी के लिए ऑनलाइन बुकिंग फ़ॉर्म का उपयोग करें या अस्पताल के रिसेप्शन पर जाएँ।", "Emergency: call 112":"आपातकाल: 112 पर कॉल करें", "Add the hospital's verified address and reception number here before publishing.":"प्रकाशित करने से पहले अस्पताल का सत्यापित पता और रिसेप्शन नंबर यहाँ जोड़ें।",
  "Patient details":"मरीज़ का विवरण", "Fields marked * are required.":"* से चिह्नित जानकारी भरना आवश्यक है।", "Full name *":"पूरा नाम *", "Mobile number *":"मोबाइल नंबर *", "10-digit number":"10 अंकों का मोबाइल नंबर", "Age *":"आयु *", "Gender *":"लिंग *", "Select":"चुनें", "Female":"महिला", "Male":"पुरुष", "Other":"अन्य", "Speciality *":"विशेषज्ञता *", "Doctor *":"डॉक्टर *", "Select speciality first":"पहले विशेषज्ञता चुनें", "Preferred date *":"पसंदीदा तारीख *", "Preferred time *":"पसंदीदा समय *", "Quick time picks":"समय चुनें", "Reason for visit":"मिलने का कारण", "Symptoms or anything the doctor should know":"लक्षण या डॉक्टर के लिए ज़रूरी जानकारी", "Book appointment":"अपॉइंटमेंट बुक करें", "Your details are shared only with the hospital team.":"आपकी जानकारी केवल अस्पताल की टीम के साथ साझा की जाएगी।", "Appointment booked":"अपॉइंटमेंट बुक हो गई", "Your queue token":"आपका क्यू टोकन", "Book appointment":"अपॉइंटमेंट बुक करें", "Book another":"एक और अपॉइंटमेंट बुक करें", "Common questions":"आम सवाल", "Quick answers before you book.":"बुकिंग से पहले कुछ ज़रूरी जवाब।", "Do I need an account to book?":"क्या बुकिंग के लिए अकाउंट ज़रूरी है?", "No. Fill in your details and you are signed in under your name, with your own patient page showing your token and status.":"नहीं। अपना विवरण भरें। आपके पेशेंट पेज पर टोकन और स्थिति दिखाई देगी।", "How will I know when it is my turn?":"मुझे अपनी बारी का पता कैसे चलेगा?", "Your patient page and the Track your token box show your position in the queue and how many patients are ahead of you.":"आपका पेशेंट पेज और टोकन ट्रैक सेक्शन क्यू में आपकी स्थिति दिखाते हैं।", "What if it is an emergency?":"अगर आपातकाल हो तो क्या करें?", "Do not book online. Call 112 or use the Emergency 24×7 card above.":"ऑनलाइन बुकिंग न करें। 112 पर कॉल करें या ऊपर दिया गया आपातकालीन विकल्प चुनें।", "Already booked? Enter the name and mobile number you booked with to open your patient page.":"पहले से बुकिंग है? अपना पेशेंट पेज खोलने के लिए वही नाम और मोबाइल नंबर दर्ज करें।", "Full name":"पूरा नाम", "Mobile number":"मोबाइल नंबर", "Open my page":"मेरा पेज खोलें", "Log in":"लॉग इन करें", "Username":"यूज़रनेम", "Password":"पासवर्ड", "Close":"बंद करें", "Check status":"स्थिति देखें", "Emergency 112":"आपातकाल 112",
  "Healthcare for Good":"बेहतर स्वास्थ्य, सबके लिए", "Today. Tomorrow. Always":"आज। कल। हमेशा", "Book an appointment":"अपॉइंटमेंट बुक करें",
  "Track my token":"मेरा टोकन देखें", "1 min":"1 मिनट", "to book online":"ऑनलाइन बुकिंग के लिए", "24×7":"24×7", "emergency desk":"आपातकालीन सहायता डेस्क", "Live":"लाइव", "queue tokens":"क्यू टोकन",
  "How can we help you today?":"आज हम आपकी कैसे मदद करें?", "Pick a service and we’ll fill in the form for you.":"सेवा चुनें और हम आपके लिए फ़ॉर्म भर देंगे।",
  "Health Checkups":"स्वास्थ्य जाँच", "Routine & full-body":"नियमित और संपूर्ण शरीर की जाँच", "Cardiology":"हृदय रोग विभाग", "Heart care":"हृदय की देखभाल", "Orthopaedics":"हड्डी एवं जोड़ विभाग", "Bones & joints":"हड्डियों और जोड़ों की देखभाल", "Paediatrics":"बाल रोग विभाग", "Child health":"बच्चों का स्वास्थ्य", "Emergency 24×7":"आपातकालीन सेवा 24×7", "Call 112":"112 पर कॉल करें",
  "Not sure who to see?":"समझ नहीं आ रहा किस डॉक्टर को दिखाएँ?", "Describe how you feel and we’ll point you to the right speciality.":"अपनी परेशानी बताएँ, हम सही विशेषज्ञ चुनने में मदद करेंगे।", "Suggest a doctor":"डॉक्टर सुझाएँ",
  "How it works":"यह कैसे काम करता है", "From booking to consultation in three steps.":"बुकिंग से परामर्श तक केवल तीन चरण।", "Our doctors":"हमारे डॉक्टर", "Book your appointment":"अपनी अपॉइंटमेंट बुक करें",
  "Your token":"आपका टोकन", "Available":"उपलब्ध", "Book with":"के साथ बुक करें", "Track your token":"अपना टोकन ट्रैक करें", "Enter your token to see your place in the queue.":"क्यू में अपनी स्थिति देखने के लिए टोकन दर्ज करें।",
  "Patient details":"मरीज़ का विवरण", "Fields marked * are required.":"* से चिह्नित जानकारी भरना आवश्यक है।", "Full name *":"पूरा नाम *", "Mobile number *":"मोबाइल नंबर *", "10-digit number":"10 अंकों का मोबाइल नंबर", "Age *":"आयु *", "Gender *":"लिंग *", "Select":"चुनें", "Female":"महिला", "Male":"पुरुष", "Other":"अन्य", "Speciality *":"विशेषज्ञता *", "Doctor *":"डॉक्टर *", "Select speciality first":"पहले विशेषज्ञता चुनें", "Preferred date *":"पसंदीदा तारीख *", "Preferred time *":"पसंदीदा समय *", "Quick time picks":"जल्दी समय चुनें", "Reason for visit":"आने का कारण", "Symptoms or anything the doctor should know":"लक्षण या डॉक्टर के लिए कोई ज़रूरी जानकारी", "Your details are shared only with the hospital team.":"आपकी जानकारी केवल अस्पताल की टीम के साथ साझा की जाएगी।", "Appointment booked":"अपॉइंटमेंट बुक हो गई", "Your queue token":"आपका क्यू टोकन", "Book appointment":"अपॉइंटमेंट बुक करें", "Book another":"एक और अपॉइंटमेंट बुक करें", "My appointments":"मेरी अपॉइंटमेंट", "Staff login":"स्टाफ लॉगिन", "Open my page":"मेरा पेज खोलें", "Waiting-room display":"प्रतीक्षालय स्क्रीन", "Emergency? Call":"आपातकाल? कॉल करें", "Open every day":"हर दिन खुला है",
  "Not sure who to see?":"समझ नहीं आ रहा किस डॉक्टर को दिखाएँ?", "Describe how you feel and we’ll point you to the right speciality.":"अपनी परेशानी बताएँ, हम सही विशेषज्ञ चुनने में मदद करेंगे।", "e.g. knee pain when climbing stairs":"जैसे: सीढ़ियाँ चढ़ते समय घुटने में दर्द", "Describe your symptoms":"अपने लक्षण बताएँ",
  "Book online":"ऑनलाइन बुक करें", "Share your details and pick a doctor, date and time.":"अपना विवरण दें और डॉक्टर, तारीख व समय चुनें।", "Get your token":"अपना टोकन पाएँ", "Your queue token and live status appear on your patient page.":"आपका क्यू टोकन और लाइव स्थिति पेशेंट पेज पर दिखाई देगी।", "See the doctor":"डॉक्टर से मिलें", "Arrive when your token is near. Your doctor sees you in order.":"टोकन आने के करीब अस्पताल पहुँचें। डॉक्टर क्रम से परामर्श देंगे।",
  "Tap a doctor to start booking with them.":"बुकिंग शुरू करने के लिए डॉक्टर चुनें।", "Available today":"आज उपलब्ध", "Book with her":"इनके साथ बुक करें", "Book with him":"इनके साथ बुक करें", "Check status":"स्थिति देखें", "Queue token":"क्यू टोकन", "Common questions":"आम सवाल", "Quick answers before you book.":"बुकिंग से पहले कुछ ज़रूरी जवाब।",
  "Do I need an account to book?":"क्या बुकिंग के लिए अकाउंट ज़रूरी है?", "No. Fill in your details and you are signed in under your name, with your own patient page showing your token and status.":"नहीं। अपना विवरण भरें। आपके नाम से पेशेंट पेज बनेगा, जहाँ टोकन और स्थिति दिखेगी।", "How will I know when it is my turn?":"मुझे अपनी बारी का पता कैसे चलेगा?", "Your patient page and the Track your token box show your position in the queue and how many patients are ahead of you.":"आपका पेशेंट पेज और टोकन ट्रैक सेक्शन क्यू में आपकी स्थिति और आगे मौजूद मरीज़ों की संख्या दिखाते हैं।", "What if it is an emergency?":"अगर आपातकाल हो तो क्या करें?", "Do not book online. Call 112 or use the Emergency 24×7 card above.":"ऑनलाइन बुकिंग न करें। 112 पर कॉल करें या ऊपर दिए गए 24×7 आपातकालीन विकल्प का उपयोग करें।", "e.g. A-028":"जैसे: A-028", "Emergency, call 112":"आपातकाल, 112 पर कॉल करें"
};
var lang = "en";
var translatableNodes = [];
var translatableAttrs = [];
function collectLandingText() {
  var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  var node;
  while ((node = walker.nextNode())) {
    if (!node.nodeValue.trim() || !node.parentElement || /SCRIPT|STYLE/.test(node.parentElement.tagName)) continue;
    translatableNodes.push({ node: node, en: node.nodeValue });
  }
  document.querySelectorAll("input[placeholder],textarea[placeholder],button[aria-label],input[aria-label],textarea[aria-label],a[aria-label],details > summary").forEach(function(el){
    ["placeholder","aria-label"].forEach(function(attr){ if(el.hasAttribute(attr)) translatableAttrs.push({el:el,attr:attr,en:el.getAttribute(attr)}); });
  });
}
function applyLandingLanguage() {
  translatableNodes.forEach(function(item){
    var original = item.en, key = original.trim(), translated = HI_TEXT[key];
    if (translated) item.node.nodeValue = original.replace(key, translated);
    else item.node.nodeValue = original;
  });
  translatableAttrs.forEach(function(item){ item.el.setAttribute(item.attr, HI_TEXT[item.en] || item.en); });
  document.querySelectorAll("select option").forEach(function(opt){
    var original = opt.getAttribute("data-en-option");
    if (original == null) { original = opt.textContent; opt.setAttribute("data-en-option", original); }
    opt.textContent = lang === "hi" ? (HI_TEXT[original.trim()] || original) : original;
  });
  document.querySelectorAll("[data-i18n]").forEach(function(el){
    var key=el.getAttribute("data-i18n");
    if (lang === "hi" && HI[key]) el.innerHTML=HI[key];
    else if (el.hasAttribute("data-en")) el.innerHTML=el.getAttribute("data-en");
  });
  document.documentElement.lang = lang;
  $("langBtn").textContent = lang === "hi" ? "English" : "हिन्दी";
}
collectLandingText();
document.querySelectorAll("[data-i18n]").forEach(function(el){el.setAttribute("data-en",el.innerHTML);});
$("langBtn").onclick = function(){ lang = lang === "en" ? "hi" : "en"; applyLandingLanguage(); };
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
