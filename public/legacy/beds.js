// CureSync — Bed & Ward management (CureSyncDB, same approach as queue.js)
// Live updates: the "storage" event re-renders every other open tab instantly.
(function () {
    var KEY = "hmsBeds", HKEY = "hmsBedHistory", WKEY = "hmsWards", LKEY = "hmsBedLog";
    var CLEAN_WARN_MIN = 30;      // a bed "cleaning" longer than this is flagged
    var FULL_PCT = 90;            // ward occupancy that triggers a warning
    var STATUSES = ["available", "occupied", "reserved", "cleaning", "maintenance"];
    var ICON = { available: "fa-bed", occupied: "fa-user-injured", reserved: "fa-bookmark", cleaning: "fa-broom", maintenance: "fa-wrench" };
    var DEFAULT_WARDS = {
        "ICU": { type: "Critical care", floor: "2", nurse: "", rate: "", count: 6 },
        "General": { type: "General", floor: "1", nurse: "", rate: "", count: 12 },
        "Maternity": { type: "Maternity", floor: "3", nurse: "", rate: "", count: 6 },
        "Emergency": { type: "Emergency", floor: "Ground", nurse: "", rate: "", count: 4 }
    };

    var beds, hist, wards, log;
    var selected = null, editing = null, fq = "", fstatus = "all", fward = "all", hq = "", histN = 15, panelSig = null;

    // ---------- helpers ----------
    function $(id) { return document.getElementById(id); }
    function esc(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }
    function load(k, d) { try { var raw = k === "loggedInUser" ? sessionStorage.getItem(k) : CureSyncDB.getItem(k); var v = JSON.parse(raw); return v == null ? d : v; } catch (e) { return d; } }
    function save() {
        try {
            CureSyncDB.setItem(KEY, JSON.stringify(beds));
            CureSyncDB.setItem(HKEY, JSON.stringify(hist));
            CureSyncDB.setItem(WKEY, JSON.stringify(wards));
            CureSyncDB.setItem(LKEY, JSON.stringify(log));
        } catch (e) { toast("Could not save — browser storage is full or blocked."); }
    }
    function toast(m) {
        var t = document.createElement("div");
        t.className = "toast"; t.setAttribute("role", "status"); t.textContent = m;
        document.body.appendChild(t);
        setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2800);
    }
    function who() { var u = load("loggedInUser", null); return u && u.name ? String(u.name) : ""; }
    function fmt(t) { return t ? new Date(t).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : "—"; }
    function dur(ms) {
        var m = Math.max(0, Math.floor(ms / 60000));
        if (m < 60) return m + "m";
        var h = Math.floor(m / 60);
        if (h < 48) return h + "h " + (m % 60) + "m";
        return Math.floor(h / 24) + "d " + (h % 24) + "h";
    }
    function find(id) { return beds.filter(function (b) { return b.id === id; })[0]; }
    function norm(s) { return String(s || "").trim().toLowerCase(); }
    function wardNames() {
        var w = Object.keys(wards);
        beds.forEach(function (b) { if (w.indexOf(b.ward) < 0) w.push(b.ward); });
        return w;
    }
    function bedsOf(w) { return beds.filter(function (b) { return b.ward === w; }); }
    function isCritical(w) { var t = (wards[w] && wards[w].type) || ""; return /critical|emergency/i.test(t) || /icu|emergency/i.test(w); }

    // ---------- state ----------
    function newId(ward) {
        var p = String(ward).replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase() || "BED";
        var n = bedsOf(ward).length + 1;
        while (find(p + "-" + n)) n++;
        return p + "-" + n;
    }
    function addBeds(ward, count) {
        for (var i = 0; i < count; i++) beds.push({ id: newId(ward), ward: ward, status: "available", patient: "", since: "" });
    }
    function seed() {
        beds = []; wards = {};
        Object.keys(DEFAULT_WARDS).forEach(function (w) {
            var d = DEFAULT_WARDS[w];
            wards[w] = { type: d.type, floor: d.floor, nurse: "", rate: "" };
            addBeds(w, d.count);
        });
    }
    function ensureMeta() {
        beds.forEach(function (b) { if (!wards[b.ward]) wards[b.ward] = { type: "", floor: "", nurse: "", rate: "" }; });
    }
    function refresh() {
        var b = load(KEY, null);
        if (!b) { seed(); hist = []; log = []; ensureMeta(); save(); return; }
        beds = b;
        hist = load(HKEY, []);
        wards = load(WKEY, {});
        log = load(LKEY, []);
        ensureMeta();
    }
    function setStatus(b, s) { b.status = s; b.stSince = Date.now(); }
    function clearPatient(b) { b.patient = ""; b.patientId = ""; b.doctor = ""; b.reason = ""; b.since = ""; b.reservedFor = ""; b.stNote = ""; b.dailyRate = 0; b.admissionFee = 0; }

    function admitTo(b, p) {
        clearPatient(b);
        b.patient = p.name; b.patientId = p.id || ""; b.doctor = p.doctor || ""; b.reason = p.reason || "";
        b.since = Date.now(); setStatus(b, "occupied");
        var wardRate = Number((wards[b.ward] || {}).rate) || 0;
        b.dailyRate = p.dailyRate != null ? Number(p.dailyRate) : wardRate;
        b.admissionFee = p.admissionFee != null ? Number(p.admissionFee) : 0;
        hist.push({ patient: p.name, patientId: p.id || "", doctor: p.doctor || "", reason: p.reason || "", ward: b.ward, bed: b.id,
            in: b.since, out: null, outcome: "", by: who(), from: p.from || "", dailyRate: b.dailyRate, admissionFee: b.admissionFee });
    }
    function release(b, next, outcome) {
        for (var i = hist.length - 1; i >= 0; i--) {
            if (hist[i].bed === b.id && !hist[i].out) { hist[i].out = Date.now(); hist[i].outcome = outcome || ""; hist[i].outBy = who(); break; }
        }
        clearPatient(b); setStatus(b, next);
    }

    // patients & doctors offered in the pickers
    function patientChoices() {
        var seen = {}, out = [];
        load("appointments", []).forEach(function (a) {
            if (!a || !a.name || a.status === "cancelled") return;
            var k = norm(a.name); if (seen[k]) return; seen[k] = 1; out.push(a);
        });
        out.sort(function (a, b) { return (b.status === "waiting" || b.status === "current") - (a.status === "waiting" || a.status === "current"); });
        return out;
    }
    function doctorChoices() {
        var seen = {}, out = [];
        load("hmsStaff", []).forEach(function (s) { if (s.role === "Doctor" && s.active !== false && !seen[norm(s.name)]) { seen[norm(s.name)] = 1; out.push(s.name); } });
        load("appointments", []).forEach(function (a) { if (a && a.doctor && !seen[norm(a.doctor)]) { seen[norm(a.doctor)] = 1; out.push(a.doctor); } });
        return out;
    }
    function nurseChoices() { return load("hmsStaff", []).filter(function (s) { return s.role === "Nurse" && s.active !== false; }).map(function (s) { return s.name; }); }
    function duplicate(name, pid, exceptId) {
        return beds.filter(function (x) {
            return x.status === "occupied" && x.id !== exceptId && ((pid && x.patientId === pid) || norm(x.patient) === norm(name));
        })[0];
    }

    // ---------- alerts ----------
    function alerts() {
        var out = [];
        wardNames().forEach(function (w) {
            var wb = bedsOf(w); if (!wb.length) return;
            var free = wb.filter(function (b) { return b.status === "available"; }).length;
            var occ = wb.filter(function (b) { return b.status === "occupied"; }).length;
            var pct = Math.round(occ / wb.length * 100);
            if (free === 0 && isCritical(w)) out.push({ c: "crit", t: "No free beds in " + w + " (" + occ + " of " + wb.length + " occupied)." });
            else if (pct >= FULL_PCT) out.push({ c: "warn", t: w + " is " + pct + "% occupied — " + free + " bed" + (free === 1 ? "" : "s") + " left." });
        });
        var stuck = beds.filter(function (b) { return b.status === "cleaning" && Date.now() - (b.stSince || Date.now()) > CLEAN_WARN_MIN * 60000; });
        if (stuck.length) out.push({ c: "info", t: stuck.length + " bed" + (stuck.length === 1 ? " has" : "s have") + " been in cleaning for over " + CLEAN_WARN_MIN + " minutes: " + stuck.map(function (b) { return b.id; }).join(", ") + "." });
        return out;
    }

    // ---------- render ----------
    function renderStats() {
        var total = beds.length, c = { available: 0, occupied: 0, reserved: 0, cleaning: 0, maintenance: 0 };
        beds.forEach(function (b) { if (c[b.status] != null) c[b.status]++; });
        var pct = total ? Math.round(c.occupied / total * 100) : 0;
        $("stats").innerHTML =
            '<div class="stat s1"><b>' + total + '</b><span>Total beds</span></div>' +
            '<div class="stat s2"><b>' + c.available + '</b><span>Available</span></div>' +
            '<div class="stat s3"><b>' + c.occupied + '</b><span>Occupied (' + pct + '%)</span></div>' +
            '<div class="stat s4"><b>' + c.cleaning + '</b><span>Cleaning</span></div>' +
            '<div class="stat s5"><b>' + (c.reserved + c.maintenance) + '</b><span>Reserved / maintenance</span></div>';
        $("alerts").innerHTML = alerts().map(function (a) {
            return '<div class="alert ' + a.c + '" role="' + (a.c === "crit" ? "alert" : "status") + '"><i class="fa-solid ' + (a.c === "info" ? "fa-circle-info" : "fa-triangle-exclamation") + '"></i><span>' + esc(a.t) + '</span></div>';
        }).join("");
    }
    function renderToolbar() {
        var sel = $("fward"), names = wardNames();
        if (fward !== "all" && names.indexOf(fward) < 0) fward = "all";
        sel.innerHTML = '<option value="all">All wards</option>' + names.map(function (w) { return '<option value="' + esc(w) + '"' + (w === fward ? " selected" : "") + '>' + esc(w) + '</option>'; }).join("");
        $("chips").innerHTML = ["all"].concat(STATUSES).map(function (s) {
            return '<button type="button" class="chip' + (fstatus === s ? " on" : "") + '" data-a="chip" data-s="' + s + '" aria-pressed="' + (fstatus === s) + '">' + s + '</button>';
        }).join("");
    }
    function matches(b) {
        if (fstatus !== "all" && b.status !== fstatus) return false;
        if (!fq) return true;
        return [b.id, b.patient, b.doctor, b.reservedFor].join(" ").toLowerCase().indexOf(fq) >= 0;
    }
    function bedHtml(b) {
        var name = b.status === "occupied" ? b.patient : b.status === "reserved" ? b.reservedFor : b.status;
        var tm = "";
        if (b.status === "occupied") tm = '<small class="tm" data-since="' + (b.since || 0) + '" data-k="los"></small>';
        else if (b.status === "cleaning") tm = '<small class="tm" data-since="' + (b.stSince || 0) + '" data-k="clean"></small>';
        var stuck = b.status === "cleaning" && Date.now() - (b.stSince || Date.now()) > CLEAN_WARN_MIN * 60000;
        return '<button type="button" class="bed ' + b.status + (stuck ? " stuck" : "") + (selected === b.id ? " sel" : "") + (matches(b) ? "" : " dim") + '" data-id="' + esc(b.id) + '" aria-pressed="' + (selected === b.id) + '" aria-label="Bed ' + esc(b.id) + ", " + esc(b.status) + (b.patient ? ", " + esc(b.patient) : "") + '">' +
            '<i class="fa-solid ' + (ICON[b.status] || "fa-bed") + '"></i>' + esc(b.id) + '<small>' + esc(name) + '</small>' + tm + '</button>';
    }
    function wardForm(w) {
        var m = wards[w] || {}, nurses = nurseChoices();
        if (m.nurse && nurses.indexOf(m.nurse) < 0) nurses.push(m.nurse);
        return '<div class="row" style="margin:0 0 14px">' +
            '<input id="ewtype" value="' + esc(m.type) + '" placeholder="Type" maxlength="30" aria-label="Ward type">' +
            '<input id="ewfloor" value="' + esc(m.floor) + '" placeholder="Floor" maxlength="10" size="8" aria-label="Floor">' +
            '<select id="ewnurse" aria-label="Nurse in charge"><option value="">No nurse in charge</option>' + nurses.map(function (n) { return '<option' + (n === m.nurse ? " selected" : "") + '>' + esc(n) + '</option>'; }).join("") + '</select>' +
            '<input id="ewrate" type="number" min="0" value="' + esc(m.rate) + '" placeholder="₹ per day" aria-label="Charge per day">' +
            '<button class="hbtn sm" type="button" data-a="savewardmeta" data-w="' + esc(w) + '">Save</button>' +
            '<button class="hbtn alt sm" type="button" data-a="cancelwardmeta">Cancel</button></div>';
    }
    function renderWards() {
        var names = wardNames().filter(function (w) { return fward === "all" || w === fward; });
        $("wards").innerHTML = names.map(function (w) {
            var wb = bedsOf(w), m = wards[w] || {};
            var free = wb.filter(function (b) { return b.status === "available"; }).length;
            var pct = wb.length ? Math.round((wb.length - free) / wb.length * 100) : 0;
            var meta = [m.type, m.floor ? "Floor " + m.floor : "", m.nurse ? "Nurse in charge: " + m.nurse : "", m.rate !== "" && m.rate != null ? "₹" + Number(m.rate).toLocaleString("en-IN") + "/day" : ""].filter(Boolean).join(" · ");
            return '<div class="box"><h3><span>' + esc(w) + '</span><em>' + free + ' of ' + wb.length + ' free</em></h3>' +
                (meta ? '<p class="wmeta">' + esc(meta) + '</p>' : '') +
                '<div class="wacts"><button class="hbtn alt sm" type="button" data-a="editward" data-w="' + esc(w) + '"><i class="fa-solid fa-pen"></i> Edit ward</button>' +
                '<button class="hbtn alt sm" type="button" data-a="addbed" data-w="' + esc(w) + '"><i class="fa-solid fa-plus"></i> Add bed</button>' +
                '<button class="hbtn red sm" type="button" data-a="delward" data-w="' + esc(w) + '"><i class="fa-solid fa-trash"></i> Delete ward</button></div>' +
                (editing === w ? wardForm(w) : "") +
                '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
                (wb.length ? '<div class="beds">' + wb.map(bedHtml).join("") + '</div>' : '<p class="sub" style="margin:0">No beds in this ward yet. Use “Add bed”.</p>') + '</div>';
        }).join("") || '<div class="box"><p class="sub" style="margin:0">No wards yet. Use “Add ward” to create one.</p></div>';
        tick();
    }
    function histRows() {
        var q = hq.toLowerCase();
        return hist.slice().reverse().filter(function (h) { return !q || [h.patient, h.ward, h.bed, h.doctor].join(" ").toLowerCase().indexOf(q) >= 0; });
    }
    function renderHist() {
        var rows = histRows();
        $("hist").innerHTML = rows.slice(0, histN).map(function (h) {
            var stay = h.out ? dur(h.out - h.in) : dur(Date.now() - h.in) + " (ongoing)";
            return "<tr><td>" + esc(h.patient) + "</td><td>" + esc(h.ward) + " / " + esc(h.bed) + "</td><td>" + esc(h.doctor || "—") + "</td><td>" + esc(h.reason || "—") + "</td><td>" + fmt(h.in) + "</td><td>" + fmt(h.out) + "</td><td>" + stay + "</td><td>" + esc(h.outcome || "—") + "</td><td>" + esc(h.by || "—") + "</td></tr>";
        }).join("") || '<tr><td colspan="9">' + (hq ? "No matching admissions" : "No admissions yet") + "</td></tr>";
        $("moreBtn").hidden = rows.length <= histN;
        $("tlog").innerHTML = log.slice().reverse().slice(0, 10).map(function (l) {
            return "<tr><td>" + fmt(l.t) + "</td><td>" + esc(l.patient) + "</td><td>" + esc(l.fromWard) + " / " + esc(l.from) + "</td><td>" + esc(l.toWard) + " / " + esc(l.to) + "</td><td>" + esc(l.reason || "—") + "</td><td>" + esc(l.by || "—") + "</td></tr>";
        }).join("") || '<tr><td colspan="6">No transfers yet</td></tr>';
    }
    function bedOptions(w, exceptId) {
        var free = bedsOf(w).filter(function (b) { return b.status === "available" && b.id !== exceptId; });
        return free.length ? free.map(function (b) { return '<option value="' + esc(b.id) + '">' + esc(b.id) + '</option>'; }).join("") : '<option value="">No free bed</option>';
    }
    function panel(force) {
        var b = selected && find(selected), body = $("panelBody"), msg = $("panelMsg");
        var sig = b ? JSON.stringify([b, beds.filter(function (x) { return x.status === "available"; }).map(function (x) { return x.id; })]) : "none";
        if (!force && sig === panelSig) return;
        panelSig = sig;
        if (!b) { selected = null; msg.textContent = "Select a bed above to see its details and actions."; body.innerHTML = ""; return; }
        msg.textContent = b.id + " (" + b.ward + ") — " + b.status;
        var h = "";
        if (b.status === "available") {
            h = '<div class="row"><input id="pname" list="plist" placeholder="Patient name (pick one or type)" autocomplete="off" aria-label="Patient name">' +
                '<input id="pdoc" list="dlist" placeholder="Doctor" autocomplete="off" aria-label="Doctor">' +
                '<input id="preason" placeholder="Reason for admission" aria-label="Reason for admission">' +
                '<input id="admitRate" type="number" min="0" step="0.01" value="' + Number((wards[b.ward] || {}).rate || 0) + '" placeholder="Daily bed charge (₹)" aria-label="Daily bed charge">' +
                '<input id="admitFee" type="number" min="0" step="0.01" value="0" placeholder="Admission fee (₹)" aria-label="Admission fee">' +
                '<button class="hbtn" type="button" data-a="admit">Admit</button></div>' +
                '<div class="row"><input id="rname" placeholder="Reserve for patient" aria-label="Reserve for patient"><button class="hbtn alt" type="button" data-a="reserve">Reserve</button></div>' +
                '<div class="row"><input id="mnote" placeholder="Maintenance reason" aria-label="Maintenance reason"><button class="hbtn alt" type="button" data-a="maint">Mark maintenance</button>' +
                '<button class="hbtn red" type="button" data-a="rmbed">Remove bed</button></div>' +
                '<datalist id="plist">' + patientChoices().map(function (a) { return '<option value="' + esc(a.name) + '">'; }).join("") + '</datalist>' +
                '<datalist id="dlist">' + doctorChoices().map(function (d) { return '<option value="' + esc(d) + '">'; }).join("") + '</datalist>';
        } else if (b.status === "occupied") {
            h = '<p class="pinfo"><b>' + esc(b.patient) + '</b>' + (b.patientId ? ' <span class="role">linked to appointment</span>' : '') + '<br>' +
                'Doctor: ' + esc(b.doctor || "—") + '<br>Reason: ' + esc(b.reason || "—") + '<br>Admitted ' + fmt(b.since) + ' · elapsed <b data-since="' + (b.since || 0) + '" data-k="los"></b>' + '<br>Billable days: <b data-since="' + (b.since || 0) + '" data-k="days"></b>' + '<br>Estimated stay total: <b data-since="' + (b.since || 0) + '" data-k="estimate" data-rate="' + Number(b.dailyRate || 0) + '" data-admission="' + Number(b.admissionFee || 0) + '"></b>' + '<br>Daily bed charge: <b>₹' + Number(b.dailyRate || 0).toLocaleString("en-IN") + '</b>' + '<br>Admission fee: <b>₹' + Number(b.admissionFee || 0).toLocaleString("en-IN") + '</b></p>' +
                '<div class="row"><select id="dreason" aria-label="Discharge outcome"><option>Recovered</option><option>Referred elsewhere</option><option>Left against advice</option><option>Other</option></select>' +
                '<button class="hbtn red" type="button" data-a="discharge">Discharge</button></div>' +
                '<div class="row"><select id="tward" aria-label="Transfer to ward">' + wardNames().map(function (w) { return '<option' + (w === b.ward ? " selected" : "") + ' value="' + esc(w) + '">' + esc(w) + '</option>'; }).join("") + '</select>' +
                '<select id="tbed" aria-label="Transfer to bed">' + bedOptions(b.ward, b.id) + '</select>' +
                '<input id="treason" placeholder="Reason for transfer" aria-label="Reason for transfer">' +
                '<button class="hbtn alt" type="button" data-a="transfer">Transfer</button></div>';
        } else if (b.status === "reserved") {
            h = '<p class="pinfo">Reserved for <b>' + esc(b.reservedFor) + '</b> since ' + fmt(b.stSince) + '.</p>' +
                '<div class="row"><input id="pdoc" list="dlist" placeholder="Doctor" autocomplete="off" aria-label="Doctor"><input id="preason" placeholder="Reason for admission" aria-label="Reason for admission">' +
                '<button class="hbtn" type="button" data-a="admitres">Admit reserved patient</button>' +
                '<button class="hbtn alt" type="button" data-a="cancelres">Cancel reservation</button></div>' +
                '<datalist id="dlist">' + doctorChoices().map(function (d) { return '<option value="' + esc(d) + '">'; }).join("") + '</datalist>';
        } else if (b.status === "cleaning") {
            h = '<p class="pinfo">Cleaning for <b data-since="' + (b.stSince || 0) + '" data-k="clean"></b>.</p><div class="row"><button class="hbtn" type="button" data-a="clean">Cleaning done → Available</button></div>';
        } else {
            h = '<p class="pinfo">Under maintenance since ' + fmt(b.stSince) + (b.stNote ? ' — ' + esc(b.stNote) : '') + '.</p><div class="row"><button class="hbtn" type="button" data-a="clean">Back to service</button>' +
                '<button class="hbtn red" type="button" data-a="rmbed">Remove bed</button></div>';
        }
        body.innerHTML = h;
        tick();
    }
    function render(force) {
        renderStats(); renderToolbar();
        var ae = document.activeElement;
        var typing = ae && /INPUT|SELECT|TEXTAREA/.test(ae.tagName) && ae.closest && ae.closest("#wards");
        if (!typing || force) renderWards();
        renderHist(); panel(force);
    }
    // keeps the live timers (stay, cleaning) current without rebuilding inputs
    function tick() {
        var els = document.querySelectorAll("[data-since]");
        for (var i = 0; i < els.length; i++) {
            var e = els[i], s = Number(e.getAttribute("data-since")) || 0;
            if (!s) { e.textContent = ""; continue; }
            var ms = Date.now() - s;
            var days = Math.max(1, Math.ceil(ms / 864e5));
            if (e.getAttribute("data-k") === "days") e.textContent = days + (days === 1 ? " day" : " days");
            else if (e.getAttribute("data-k") === "estimate") e.textContent = "₹" + (days * Number(e.getAttribute("data-rate") || 0) + Number(e.getAttribute("data-admission") || 0)).toLocaleString("en-IN") + " (including admission fee)";
            else e.textContent = dur(ms);
            if (e.getAttribute("data-k") === "clean" && e.parentNode && e.parentNode.classList && e.parentNode.classList.contains("bed")) {
                e.parentNode.classList.toggle("stuck", ms > CLEAN_WARN_MIN * 60000);
            }
        }
    }
    setInterval(tick, 30000);

    // ---------- actions ----------
    var NEEDS = {
        admit: ["available"], reserve: ["available"], maint: ["available"], rmbed: ["available", "maintenance"],
        discharge: ["occupied"], transfer: ["occupied"], clean: ["cleaning", "maintenance"], cancelres: ["reserved"], admitres: ["reserved"]
    };
    function val(id) { var e = $(id); return e ? e.value.trim() : ""; }

    function act(a, el) {
        var billFor = null;
        refresh();                                   // always act on the latest data (another tab may have changed it)
        var w = el.getAttribute("data-w");
        if (a === "chip") { fstatus = el.getAttribute("data-s"); render(); return; }
        if (a === "more") { histN += 15; renderHist(); return; }
        if (a === "export") { exportCsv(); return; }
        if (a === "showaddward") { $("wardForm").hidden = false; $("wname").focus(); return; }
        if (a === "hideaddward") { $("wardForm").hidden = true; return; }
        if (a === "addward") { return addWard(); }
        if (a === "editward") { editing = w; render(true); return; }
        if (a === "cancelwardmeta") { editing = null; render(true); return; }
        if (a === "savewardmeta") {
            if (!wards[w]) return;
            var rate = val("ewrate");
            wards[w] = { type: val("ewtype"), floor: val("ewfloor"), nurse: $("ewnurse").value, rate: rate === "" ? "" : Math.max(0, Number(rate)) };
            editing = null; save(); render(true); toast(w + " updated"); return;
        }
        if (a === "addbed") { addBeds(w, 1); save(); render(true); toast("Added " + beds[beds.length - 1].id + " to " + w); return; }
        if (a === "delward") {
            var busy = bedsOf(w).filter(function (b) { return b.status === "occupied" || b.status === "reserved"; });
            if (busy.length) { toast("Can't delete " + w + " — " + busy.length + " bed(s) are occupied or reserved."); return; }
            if (!confirm("Delete ward " + w + " and its " + bedsOf(w).length + " bed(s)? This cannot be undone.")) return;
            beds = beds.filter(function (b) { return b.ward !== w; }); delete wards[w];
            if (selected && !find(selected)) selected = null;
            save(); render(true); toast(w + " deleted"); return;
        }

        var b = selected && find(selected);
        if (!b) { toast("That bed no longer exists."); selected = null; render(true); return; }
        if (NEEDS[a] && NEEDS[a].indexOf(b.status) < 0) { toast(b.id + " was just changed (now " + b.status + "). Review and try again."); render(true); return; }

        if (a === "admit" || a === "admitres") {
            var name = a === "admit" ? val("pname") : b.reservedFor, doc = val("pdoc"), reason = val("preason"), pid = "";
            if (!name) { toast("Enter the patient name"); return; }
            var appt = patientChoices().filter(function (x) { return norm(x.name) === norm(name); })[0];
            if (appt) { pid = appt.id || ""; if (!doc) doc = appt.doctor || ""; }
            var dup = duplicate(name, pid, b.id);
            if (dup) { toast(name + " is already admitted in " + dup.id + " (" + dup.ward + ")."); return; }
            var dailyRate = a === "admit" ? val("admitRate") : String(Number((wards[b.ward] || {}).rate) || 0);
            var admissionFee = a === "admit" ? val("admitFee") : "0";
            if (dailyRate === "" || Number(dailyRate) < 0 || admissionFee === "" || Number(admissionFee) < 0) { toast("Enter valid non-negative admission and daily charges."); return; }
            admitTo(b, { name: name, id: pid, doctor: doc, reason: reason, dailyRate: Number(dailyRate), admissionFee: Number(admissionFee) });
            toast(name + " admitted to " + b.id);
        } else if (a === "reserve") {
            var rn = val("rname"); if (!rn) { toast("Enter the patient name to reserve for"); return; }
            clearPatient(b); b.reservedFor = rn; setStatus(b, "reserved");
        } else if (a === "cancelres") { clearPatient(b); setStatus(b, "available"); }
        else if (a === "maint") {
            var note = val("mnote"); if (!note) { toast("Enter a maintenance reason"); return; }
            clearPatient(b); b.stNote = note; setStatus(b, "maintenance");
        } else if (a === "discharge") {
            if (!confirm("Discharge " + b.patient + " from " + b.id + "?")) return;
            var oc = $("dreason").value, nm = b.patient;
            release(b, "cleaning", oc);
            // Finalize the bed charge automatically when the stay duration is known.
            try {
                var rawBills = CureSyncDB.getItem("hmsBills"), allBills = rawBills ? JSON.parse(rawBills) : [];
                var histEntry = hist[hist.length - 1];
                if (histEntry && histEntry.out) {
                    var stayKey = histEntry.bed + "@" + histEntry.in;
                    var exists = allBills.some(function (bill) { return !bill.void && (bill.items || []).some(function (it) { return it.stay === stayKey; }); });
                    if (!exists) {
                        var days = Math.max(1, Math.ceil((histEntry.out - histEntry.in) / 864e5));
                        var rate = Number(histEntry.dailyRate) || 0;
                        var items = [{ d: "Bed " + histEntry.bed + " (" + histEntry.ward + " ward) — " + days + " day" + (days > 1 ? "s" : ""), q: days, r: rate, category: "Bed", date: new Date(histEntry.in).toISOString().slice(0, 10), patientId: histEntry.patientId || "", stay: stayKey }];
                        var admission = Number(histEntry.admissionFee) || 0;
                        if (admission > 0) items.push({ d: "Admission fee — " + histEntry.bed, q: 1, r: admission, category: "Admission", date: new Date(histEntry.in).toISOString().slice(0, 10), patientId: histEntry.patientId || "", admission: stayKey });
                        var no = allBills.reduce(function (m, bill) { return Math.max(m, Number(bill.no) || 1000); }, 1000) + 1;
                        allBills.push({ id: "B" + no, no: no, patient: nm, patientId: histEntry.patientId || "", visitType: "admission", admissionId: stayKey, doctor: histEntry.doctor || "", created: Date.now(), discount: 0, payments: [], items: items });
                        CureSyncDB.setItem("hmsBills", JSON.stringify(allBills));
                    }
                }
            } catch (billingError) { console.warn("Bed bill could not be generated:", billingError); }
            billFor = nm; toast(nm + " discharged — bed bill generated automatically; " + b.id + " is now being cleaned");
        } else if (a === "transfer") {
            var tw = $("tward").value, tid = $("tbed").value, t = tid && find(tid);
            if (!t || t.status !== "available" || t.id === b.id) { toast("Pick a free bed to transfer to"); return; }
            var p = { name: b.patient, id: b.patientId, doctor: b.doctor, reason: b.reason, from: b.id, dailyRate: b.dailyRate, admissionFee: b.admissionFee }, tr = val("treason");
            release(b, "cleaning", "Transferred to " + t.id);
            admitTo(t, p);
            log.push({ t: Date.now(), patient: p.name, from: b.id, fromWard: b.ward, to: t.id, toWard: t.ward, reason: tr, by: who() });
            selected = t.id; toast(p.name + " moved to " + t.id);
        } else if (a === "clean") { clearPatient(b); setStatus(b, "available"); }
        else if (a === "rmbed") {
            if (!confirm("Remove bed " + b.id + " permanently?")) return;
            beds = beds.filter(function (x) { return x.id !== b.id; }); selected = null;
        }
        save(); render(true);
        if (billFor) { window.location.href = "billing.html?patient=" + encodeURIComponent(billFor) + "&source=bed-discharge"; }
    }
    function addWard() {
        var name = val("wname"), cnt = parseInt($("wcount").value, 10), rate = val("wrate");
        if (!name) { toast("Enter a ward name"); return; }
        if (wardNames().some(function (w) { return norm(w) === norm(name); })) { toast("A ward named " + name + " already exists."); return; }
        if (isNaN(cnt) || cnt < 0 || cnt > 50) { toast("Number of beds must be between 0 and 50"); return; }
        wards[name] = { type: val("wtype"), floor: val("wfloor"), nurse: "", rate: rate === "" ? "" : Math.max(0, Number(rate)) };
        addBeds(name, cnt);
        save();
        ["wname", "wtype", "wfloor", "wrate"].forEach(function (i) { $(i).value = ""; });
        $("wcount").value = 4; $("wardForm").hidden = true;
        render(true); toast("Ward " + name + " created");
    }
    function exportCsv() {
        var rows = [["Patient", "Ward", "Bed", "Doctor", "Reason", "Admitted", "Discharged", "Outcome", "Admitted by", "Discharged by"]];
        hist.forEach(function (h) { rows.push([h.patient, h.ward, h.bed, h.doctor, h.reason, h.in ? new Date(h.in).toISOString() : "", h.out ? new Date(h.out).toISOString() : "", h.outcome, h.by, h.outBy]); });
        var text = rows.map(function (r) {
            return r.map(function (c) {
                c = String(c == null ? "" : c);
                if (/^[=+\-@\t\r]/.test(c)) c = "'" + c;      // stop spreadsheet formula injection
                return '"' + c.replace(/"/g, '""') + '"';
            }).join(",");
        }).join("\n");
        var a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
        a.download = "admissions.csv"; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }

    // ---------- events ----------
    document.addEventListener("click", function (e) {
        var bedEl = e.target.closest(".bed");
        if (bedEl) { refresh(); selected = bedEl.getAttribute("data-id"); render(true); return; }
        var el = e.target.closest("[data-a]");
        if (el) act(el.getAttribute("data-a"), el);
    });
    document.addEventListener("input", function (e) {
        if (e.target.id === "q") { fq = e.target.value.trim().toLowerCase(); renderWards(); }
        else if (e.target.id === "hq") { hq = e.target.value.trim(); histN = 15; renderHist(); }
        else if (e.target.id === "pname") {           // picking a known patient pre-fills the doctor
            var a = patientChoices().filter(function (x) { return norm(x.name) === norm(e.target.value); })[0];
            if (a && a.doctor && $("pdoc") && !$("pdoc").value) $("pdoc").value = a.doctor;
        }
    });
    document.addEventListener("change", function (e) {
        if (e.target.id === "fward") { fward = e.target.value; renderWards(); }
        else if (e.target.id === "tward") { var b = selected && find(selected); $("tbed").innerHTML = bedOptions(e.target.value, b && b.id); }
    });
    // live sync across tabs / windows
    window.addEventListener("storage", function (e) {
        if (e.key === KEY || e.key === HKEY || e.key === WKEY || e.key === LKEY || e.key === null) { refresh(); render(); }
    });

    refresh();
    render(true);
})();
