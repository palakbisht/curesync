// CureSync — Billing & Fees: consultation fees, bed charges, bills, payments, receipts (CureSyncDB)
(function () {
    var BK = "hmsBills", FK = "hmsDocFees", SK = "hmsBillSettings";
    var MODES = ["Cash", "UPI", "Card", "Insurance"];

    function $(id) { return document.getElementById(id); }
    function esc(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }
    function load(k, d) { try { var raw = k === "loggedInUser" ? sessionStorage.getItem(k) : CureSyncDB.getItem(k); var v = JSON.parse(raw); return v == null ? d : v; } catch (e) { return d; } }
    function put(k, v) { try { CureSyncDB.setItem(k, JSON.stringify(v)); } catch (e) { toast("Could not save — browser storage is full or blocked."); } }
    function norm(s) { return String(s || "").trim().toLowerCase(); }
    function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
    function inr(n) { n = Number(n || 0); return (n < 0 ? "−" : "") + "₹" + Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 }); }
    function isAdmin() { var u = load("loggedInUser", null); return !!u && String(u.role).toLowerCase() === "admin"; }
    function isVoid(b) { return !!b.void; }
    function fdate(ms) { return new Date(ms).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }); }
    function toast(m) {
        var x = document.createElement("div");
        x.className = "toast"; x.setAttribute("role", "status"); x.textContent = m;
        document.body.appendChild(x);
        setTimeout(function () { if (x.parentNode) x.parentNode.removeChild(x); }, 3200);
    }

    var bills, fees, settings, wards;
    var draft = [];                 // items of the bill being built
    var filter = "all", q = "", payId = null;

    function refresh() {
        bills = load(BK, []); fees = load(FK, {}); settings = load(SK, { defaultFee: 500 }); wards = load("hmsWards", {});
        if (settings.defaultFee == null) settings.defaultFee = 500;
    }

    // ---------- money ----------
    function sub(items) { return items.reduce(function (s, i) { return s + Number(i.q) * Number(i.r); }, 0); }
    function totalOf(b) { return Math.max(0, sub(b.items) - Number(b.discount || 0)); }
    function paidOf(b) { return (b.payments || []).reduce(function (s, p) { return s + Number(p.amt); }, 0); }
    function dueOf(b) { return isVoid(b) ? 0 : Math.max(0, totalOf(b) - paidOf(b)); }
    function statusOf(b) { return isVoid(b) ? "void" : dueOf(b) <= 0 ? "paid" : paidOf(b) > 0 ? "partial" : "unpaid"; }
    function feeFor(doc) { var f = fees[norm(doc)]; return f != null && f !== "" ? Number(f) : Number(settings.defaultFee) || 0; }

    // ---------- people ----------
    function doctors() {
        var seen = {}, out = [];
        load("hmsStaff", []).forEach(function (s) { if (s.role === "Doctor" && s.active !== false && !seen[norm(s.name)]) { seen[norm(s.name)] = 1; out.push(s.name); } });
        load("appointments", []).forEach(function (a) { if (a && a.doctor && !seen[norm(a.doctor)]) { seen[norm(a.doctor)] = 1; out.push(a.doctor); } });
        return out;
    }
    function patients() {
        var seen = {}, out = [];
        function add(n) { if (n && !seen[norm(n)]) { seen[norm(n)] = 1; out.push(n); } }
        load("appointments", []).forEach(function (a) { if (a && a.status !== "cancelled") add(a.name); });
        load("hmsBedHistory", []).forEach(function (h) { add(h.patient); });
        bills.forEach(function (b) { add(b.patient); });
        return out;
    }

    // ---------- tabs ----------
    $("tabs").addEventListener("click", function (e) {
        var p = e.target.getAttribute("data-p"); if (!p) return;
        document.querySelectorAll(".tab").forEach(function (b) { b.classList.toggle("on", b === e.target); });
        document.querySelectorAll(".pane").forEach(function (x) { x.classList.toggle("on", x.id === p); });
        renderAll();
    });
    function openTab(p) { document.querySelector('.tab[data-p="' + p + '"]').click(); }

    // ---------- new bill ----------
    function billedKeys() {
        var k = {};
        bills.forEach(function (b) { if (isVoid(b)) return; b.items.forEach(function (i) { if (i.consult) k["c" + i.consult] = 1; if (i.stay) k["s" + i.stay] = 1; if (i.admission) k["a" + i.admission] = 1; }); });
        draft.forEach(function (i) { if (i.consult) k["c" + i.consult] = 1; if (i.stay) k["s" + i.stay] = 1; if (i.admission) k["a" + i.admission] = 1; });
        return k;
    }
    function note(html) { $("bNotes").innerHTML = html ? '<div class="alert info" style="margin:12px 0 0">' + html + "</div>" : ""; }
    function autoAdd() {
        var name = $("bPatient").value.trim();
        if (!name) { alert("Enter the patient name first."); return; }
        var done = billedKeys(), added = 0, msgs = [];
        load("appointments", []).forEach(function (a) {
            var aid = a && (a.id || norm(a.name) + "|" + a.doctor + "|" + a.date + "|" + a.time);
            if (!a || norm(a.name) !== norm(name) || a.status !== "completed" || done["c" + aid]) return;
            draft.push({ d: "Consultation — " + a.doctor + (a.date ? " (" + a.date + ")" : ""), q: 1, r: feeFor(a.doctor), consult: aid }); added++;
            if (!$("bDoctor").value) $("bDoctor").value = a.doctor;
        });
        load("hmsBedHistory", []).forEach(function (h) {
            if (norm(h.patient) !== norm(name)) return;
            if (!h.out) { msgs.push("Currently admitted in " + esc(h.ward) + " (" + esc(h.bed) + "). Add bed charges after discharge."); return; }
            var key = h.bed + "@" + h.in; if (done["s" + key]) return;
            var rate = h.dailyRate != null ? Number(h.dailyRate) : (Number((wards[h.ward] || {}).rate) || 0);
            var days = Math.max(1, Math.ceil((h.out - h.in) / 864e5));
            draft.push({ d: "Bed " + h.bed + " (" + h.ward + " ward) — " + days + " day" + (days > 1 ? "s" : ""), q: days, r: rate, stay: key }); added++;
            var fee = Number(h.admissionFee) || 0;
            if (fee > 0 && !done["a" + key]) { draft.push({ d: "Admission fee — " + h.bed, q: 1, r: fee, admission: key }); added++; }
            if (!rate) msgs.push("No daily charge is set for the " + esc(h.ward) + " ward. Enter the rate below or set it on the Beds page.");
        });
        if (!added && !msgs.length) msgs.push("No unbilled completed visits or discharged stays found for " + esc(name) + ". Add items by hand below.");
        else if (added) msgs.unshift("Added " + added + " charge" + (added > 1 ? "s" : "") + " — check the amounts before creating the bill.");
        note(msgs.join("<br>")); renderDraft();
    }
    function renderDraft() {
        $("bItems").innerHTML = draft.map(function (i, n) {
            return "<tr><td><input data-n=\"" + n + "\" data-f=\"d\" value=\"" + esc(i.d) + "\" style=\"width:100%;min-width:220px\"></td>" +
                '<td><input type="number" min="1" data-n="' + n + '" data-f="q" value="' + esc(i.q) + '" style="width:76px"></td>' +
                '<td><input type="number" min="0" data-n="' + n + '" data-f="r" value="' + esc(i.r) + '" style="width:110px"></td>' +
                '<td id="amt' + n + '">' + inr(i.q * i.r) + '</td><td><button class="hbtn red sm" data-rm="' + n + '">Remove</button></td></tr>';
        }).join("") || '<tr><td colspan="5">No items yet. Use Auto-add charges, + Consultation fee, or add an item below.</td></tr>';
        $("bCount").textContent = draft.length ? draft.length + " item" + (draft.length > 1 ? "s" : "") : "";
        totals();
    }
    function totals() {
        var s = sub(draft), disc = Math.max(0, Number($("bDisc").value) || 0);
        $("tSub").textContent = inr(s); $("tTotal").textContent = inr(Math.max(0, s - disc));
    }
    $("bItems").addEventListener("input", function (e) {
        var n = e.target.getAttribute("data-n"); if (n == null) return;
        var f = e.target.getAttribute("data-f"); draft[n][f] = f === "d" ? e.target.value : Number(e.target.value);
        var a = $("amt" + n); if (a) a.textContent = inr(draft[n].q * draft[n].r); totals();
    });
    $("bItems").addEventListener("click", function (e) {
        var n = e.target.getAttribute("data-rm"); if (n == null) return;
        draft.splice(Number(n), 1); renderDraft();
    });
    $("bDisc").addEventListener("input", totals);
    $("bAuto").addEventListener("click", autoAdd);
    $("bConsult").addEventListener("click", function () {
        var doc = $("bDoctor").value; if (!doc) { alert("Choose a doctor first."); return; }
        draft.push({ d: "Consultation — " + doc, q: 1, r: feeFor(doc) }); renderDraft();
    });
    $("iAdd").addEventListener("click", function () {
        var d = $("iDesc").value.trim(), qn = Number($("iQty").value), r = Number($("iRate").value);
        if (!d || !(qn > 0) || !(r >= 0) || $("iRate").value === "") { alert("Enter a description, a quantity and a rate."); return; }
        var category = $("iCategory") ? $("iCategory").value : "Other";
        var chargeDate = $("iDate") && $("iDate").value ? $("iDate").value : iso(new Date());
        var patientId = $("iPatientId") ? $("iPatientId").value.trim() : "";
        draft.push({ d: d, q: qn, r: r, category: category, date: chargeDate, patientId: patientId });
        $("iDesc").value = ""; $("iQty").value = 1; $("iRate").value = ""; if ($("iPatientId")) $("iPatientId").value = ""; renderDraft();
    });
    function resetDraft() {
        draft = []; $("bPatient").value = ""; $("bDoctor").value = ""; $("bDisc").value = 0; $("bPay").value = 0; note(""); renderDraft();
    }
    $("bReset").addEventListener("click", resetDraft);
    $("bCreate").addEventListener("click", function () {
        refresh();
        var name = $("bPatient").value.trim(), disc = Math.max(0, Number($("bDisc").value) || 0), pay = Math.max(0, Number($("bPay").value) || 0);
        if (!name) { alert("Enter the patient name."); return; }
        if (!draft.length) { alert("Add at least one item."); return; }
        for (var i = 0; i < draft.length; i++) {
            if (!String(draft[i].d).trim() || !(draft[i].q > 0) || !(draft[i].r >= 0)) { alert("Check item " + (i + 1) + ": it needs a description, a quantity above 0 and a rate."); return; }
        }
        var s = sub(draft); if (disc > s) { alert("Discount cannot be more than the subtotal."); return; }
        var total = s - disc; if (pay > total) { alert("Amount paid cannot be more than the total (" + inr(total) + ")."); return; }
        var done = {}; bills.forEach(function (b) { if (isVoid(b)) return; b.items.forEach(function (it) { if (it.consult) done["c" + it.consult] = 1; if (it.stay) done["s" + it.stay] = 1; }); });
        var dup = draft.filter(function (it) { return (it.consult && done["c" + it.consult]) || (it.stay && done["s" + it.stay]); })[0];
        if (dup) { alert("\"" + dup.d + "\" is already on another bill. Remove it from this one."); return; }
        var no = bills.reduce(function (m, b) { return Math.max(m, b.no); }, 1000) + 1;
        var known = patients().filter(function (n) { return norm(n) === norm(name); })[0];
        var b = { id: "B" + no, no: no, patient: known || name, doctor: $("bDoctor").value, created: Date.now(), items: JSON.parse(JSON.stringify(draft)), discount: disc, payments: [] };
        if (pay > 0) b.payments.push({ amt: pay, mode: $("bMode").value, at: Date.now() });
        bills.push(b); put(BK, bills); resetDraft(); toast("Bill " + b.id + " created"); openTab("pBills");
    });

    // ---------- bills ----------
    var FILTERS = ["all", "unpaid", "partial", "paid", "void"];
    var payKind = "pay";
    function renderBills() {
        $("chips").innerHTML = FILTERS.map(function (f) { return '<button class="chip' + (filter === f ? " on" : "") + '" data-f="' + f + '">' + f + "</button> "; }).join("");
        var list = bills.slice().reverse().filter(function (b) {
            return (filter === "all" || statusOf(b) === filter) && (!q || norm(b.patient).indexOf(q) >= 0 || norm(b.id).indexOf(q) >= 0);
        });
        $("bBody").innerHTML = list.map(function (b) {
            var st = statusOf(b);
            return "<tr><td>" + b.id + "</td><td>" + esc(b.patient) + "</td><td>" + fdate(b.created) + "</td><td>" + inr(totalOf(b)) + "</td><td>" + inr(paidOf(b)) + "</td><td>" + inr(dueOf(b)) +
                '</td><td><span class="tag ' + (st === "paid" ? "present" : st === "partial" ? "late" : st === "void" ? "void" : "absent") + '">' + st + "</span></td><td>" +
                (dueOf(b) > 0 ? '<button class="hbtn sm" data-pay="' + b.id + '">Pay</button> ' : "") +
                '<button class="hbtn alt sm" data-rc="' + b.id + '">Receipt</button>' +
                (isAdmin() && !isVoid(b) ? (paidOf(b) > 0 ? ' <button class="hbtn red sm" data-refund="' + b.id + '">Refund</button>' : ' <button class="hbtn red sm" data-void="' + b.id + '">Void</button>') : "") + "</td></tr>";
        }).join("") || '<tr><td colspan="8">No bills found.</td></tr>';
        var pb = payId && bills.filter(function (b) { return b.id === payId; })[0];
        $("payBox").hidden = !pb;
        if (pb) {
            $("payTitle").textContent = payKind === "refund" ? "Refund — " + pb.id + " (" + pb.patient + ", paid " + inr(paidOf(pb)) + ")" : "Record payment — " + pb.id + " (" + pb.patient + ", due " + inr(dueOf(pb)) + ")";
            $("payMode").hidden = payKind === "refund"; $("payNote").hidden = payKind !== "refund";
            $("payGo").textContent = payKind === "refund" ? "Record refund" : "Record payment";
        }
        $("bHint").hidden = isAdmin();
    }
    $("chips").addEventListener("click", function (e) { var f = e.target.getAttribute("data-f"); if (f) { filter = f; renderBills(); } });
    $("bSearch").addEventListener("input", function () { q = norm(this.value); renderBills(); });
    $("bBody").addEventListener("click", function (e) {
        var pay = e.target.getAttribute("data-pay"), rc = e.target.getAttribute("data-rc"), rf = e.target.getAttribute("data-refund"), vd = e.target.getAttribute("data-void");
        function find(id) { return bills.filter(function (x) { return x.id === id; })[0]; }
        if (pay) {
            payKind = "pay"; payId = pay; $("payAmt").value = dueOf(find(pay)); renderBills(); $("payBox").scrollIntoView({ behavior: "smooth", block: "nearest" });
        } else if (rf) {
            if (!isAdmin()) { alert("Refunds need an admin login."); return; }
            payKind = "refund"; payId = rf; $("payAmt").value = paidOf(find(rf)); $("payNote").value = ""; renderBills(); $("payBox").scrollIntoView({ behavior: "smooth", block: "nearest" });
        } else if (vd) {
            if (!isAdmin()) { alert("Voiding a bill needs an admin login."); return; }
            var b = find(vd); if (!b || paidOf(b) > 0) { alert("Refund the payments first, then void the bill."); return; }
            var why = prompt("Reason for voiding " + vd + "?"); if (why == null) return; why = why.trim();
            if (!why) { alert("A reason is required to void a bill."); return; }
            var u = load("loggedInUser", {}); b.void = { at: Date.now(), reason: why, by: u && u.name ? u.name : "" };
            put(BK, bills); if (payId === vd) payId = null; toast("Bill " + vd + " voided"); renderAll();
        } else if (rc) receipt(rc);
    });
    $("payCancel").addEventListener("click", function () { payId = null; renderBills(); });
    $("payGo").addEventListener("click", function () {
        var b = bills.filter(function (x) { return x.id === payId; })[0]; if (!b) return;
        var amt = Number($("payAmt").value);
        if (!(amt > 0)) { alert("Enter an amount above 0."); return; }
        if (payKind === "refund") {
            if (!isAdmin()) { alert("Refunds need an admin login."); return; }
            var note = $("payNote").value.trim();
            if (amt > paidOf(b)) { alert("That is more than was paid (" + inr(paidOf(b)) + ")."); return; }
            if (!note) { alert("Enter a reason for the refund."); return; }
            b.payments.push({ amt: -amt, mode: "Refund", note: note, at: Date.now() }); put(BK, bills);
            toast("Refund of " + inr(amt) + " recorded for " + b.id); payId = null; renderAll(); return;
        }
        if (amt > dueOf(b)) { alert("That is more than the amount due (" + inr(dueOf(b)) + ")."); return; }
        b.payments.push({ amt: amt, mode: $("payMode").value, at: Date.now() }); put(BK, bills);
        toast("Payment of " + inr(amt) + " recorded for " + b.id); payId = null; renderAll();
    });
    function receipt(id) {
        var b = bills.filter(function (x) { return x.id === id; })[0]; if (!b) return;
        var w = window.open("", "_blank"); if (!w) { alert("Allow pop-ups to print the receipt."); return; }
        var rows = b.items.map(function (i) { return "<tr><td>" + esc(i.d) + '</td><td class="r">' + i.q + '</td><td class="r">' + inr(i.r) + '</td><td class="r">' + inr(i.q * i.r) + "</td></tr>"; }).join("");
        var pays = (b.payments || []).map(function (p) { return "<tr><td>" + fdate(p.at) + " · " + esc(p.mode) + (p.note ? " (" + esc(p.note) + ")" : "") + '</td><td class="r">' + inr(p.amt) + "</td></tr>"; }).join("") || '<tr><td colspan="2">No payments yet</td></tr>';
        w.document.write("<!DOCTYPE html><html><head><title>Receipt " + b.id + "</title><style>body{font-family:Arial,sans-serif;max-width:640px;margin:30px auto;color:#111}table{width:100%;border-collapse:collapse;margin:10px 0}td,th{padding:7px 4px;border-bottom:1px solid #ddd;text-align:left}.r{text-align:right}h2{margin:0}.m{color:#555;margin:2px 0}.tot td{font-weight:bold}</style></head><body>" +
            "<h2>CureSync Hospital — " + (isVoid(b) ? "VOID bill" : dueOf(b) > 0 ? "Bill" : "Receipt") + " " + b.id + "</h2>" + (isVoid(b) ? "<p class=\"m\">Voided " + fdate(b.void.at) + ": " + esc(b.void.reason) + "</p>" : "") + "<p class=\"m\">Date: " + fdate(b.created) + "</p><p class=\"m\">Patient: <b>" + esc(b.patient) + "</b>" + (b.doctor ? " · Doctor: " + esc(b.doctor) : "") + "</p>" +
            "<table><tr><th>Description</th><th class=\"r\">Qty</th><th class=\"r\">Rate</th><th class=\"r\">Amount</th></tr>" + rows + "</table><table>" +
            '<tr><td>Subtotal</td><td class="r">' + inr(sub(b.items)) + "</td></tr>" + (b.discount ? '<tr><td>Discount</td><td class="r">−' + inr(b.discount) + "</td></tr>" : "") +
            '<tr class="tot"><td>Total</td><td class="r">' + inr(totalOf(b)) + "</td></tr></table><h3>Payments</h3><table>" + pays + '<tr class="tot"><td>Paid</td><td class="r">' + inr(paidOf(b)) + '</td></tr><tr class="tot"><td>Balance due</td><td class="r">' + inr(dueOf(b)) + "</td></tr></table>" +
            "<script>window.print()<\/script></body></html>");
        w.document.close();
    }

    // ---------- fees ----------
    function renderFees() {
        $("fDefault").value = settings.defaultFee;
        $("fBody").innerHTML = doctors().map(function (d) {
            var f = fees[norm(d)];
            return "<tr><td>" + esc(d) + '</td><td><input type="number" min="0" data-doc="' + esc(d) + '" value="' + (f != null ? esc(f) : "") + '" placeholder="' + esc(settings.defaultFee) + ' (default)" style="width:150px"></td></tr>';
        }).join("") || '<tr><td colspan="2">No doctors yet. Add them on the Staff page.</td></tr>';
        $("wBody").innerHTML = Object.keys(wards).map(function (w) {
            var r = wards[w].rate;
            return "<tr><td>" + esc(w) + "</td><td>" + esc(wards[w].type || "—") + "</td><td>" + (r === "" || r == null ? '<span class="tag absent">not set</span>' : inr(r)) + "</td></tr>";
        }).join("") || '<tr><td colspan="3">No wards yet.</td></tr>';
    }
    $("fSave").addEventListener("click", function () {
        var def = Number($("fDefault").value);
        if ($("fDefault").value === "" || def < 0) { alert("Enter a default fee of 0 or more."); return; }
        settings.defaultFee = def; fees = {};
        document.querySelectorAll("#fBody input").forEach(function (i) {
            if (i.value === "") return;
            if (Number(i.value) < 0) return;
            fees[norm(i.getAttribute("data-doc"))] = Number(i.value);
        });
        put(FK, fees); put(SK, settings); toast("Fees saved. Existing bills keep their old amounts."); renderFees();
    });

    // ---------- summary ----------
    function renderSummary() {
        var today = iso(new Date()), month = today.slice(0, 7), byDay = {}, tToday = 0, tMonth = 0, due = 0, monthBills = 0;
        bills.forEach(function (b) {
            if (!isVoid(b) && iso(new Date(b.created)).slice(0, 7) === month) monthBills++;
            due += dueOf(b);
            (b.payments || []).forEach(function (p) {
                var d = iso(new Date(p.at)); byDay[d] = byDay[d] || { n: 0, amt: 0 }; byDay[d].n++; byDay[d].amt += Number(p.amt);
                if (d === today) tToday += Number(p.amt); if (d.slice(0, 7) === month) tMonth += Number(p.amt);
            });
        });
        $("sStats").innerHTML = '<div class="stat s2"><b>' + inr(tToday) + "</b><span>Collected today</span></div>" +
            '<div class="stat s1"><b>' + inr(tMonth) + "</b><span>Collected this month</span></div>" +
            '<div class="stat s3"><b>' + inr(due) + "</b><span>Outstanding dues</span></div>" +
            '<div class="stat s4"><b>' + monthBills + "</b><span>Bills this month</span></div>";
        var rows = "";
        for (var i = 0; i < 7; i++) {
            var d = new Date(); d.setDate(d.getDate() - i); var k = iso(d), v = byDay[k] || { n: 0, amt: 0 };
            rows += "<tr><td>" + d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }) + "</td><td>" + v.n + "</td><td>" + inr(v.amt) + "</td></tr>";
        }
        $("sDays").innerHTML = rows;
        $("sDue").innerHTML = bills.filter(function (b) { return dueOf(b) > 0; }).map(function (b) {
            return "<tr><td>" + b.id + "</td><td>" + esc(b.patient) + "</td><td>" + fdate(b.created) + "</td><td>" + inr(dueOf(b)) + "</td></tr>";
        }).join("") || '<tr><td colspan="4">Nothing outstanding.</td></tr>';
    }

    function renderAll() {
        $("patList").innerHTML = patients().map(function (n) { return '<option value="' + esc(n) + '">'; }).join("");
        var cur = $("bDoctor").value;
        $("bDoctor").innerHTML = '<option value="">Doctor (optional)</option>' + doctors().map(function (d) { return "<option>" + esc(d) + "</option>"; }).join("");
        $("bDoctor").value = cur;
        renderBills(); renderFees(); renderSummary();
    }
    $("bMode").innerHTML = $("payMode").innerHTML = MODES.map(function (m) { return "<option>" + m + "</option>"; }).join("");
    window.addEventListener("storage", function () { refresh(); renderAll(); });
    refresh(); renderDraft(); renderAll();
    var pre = new URLSearchParams(window.location.search).get("patient");
    if (pre) { $("bPatient").value = pre; autoAdd(); }
})();
