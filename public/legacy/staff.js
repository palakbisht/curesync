// CureSync — Staff management: staff, duty roster, attendance & leave, payroll (CureSyncDB)
(function () {
    var SHIFTS = [
        { id: "M", name: "Morning", start: 6, len: 8 },
        { id: "E", name: "Evening", start: 14, len: 8 },
        { id: "N", name: "Night", start: 22, len: 8 }
    ];
    var GRACE = 10, WORK_DAYS = 26;
    var MAX_WEEK_SHIFTS = 6;            // roster rule: at most 6 shifts in a Mon-Sun week
    var MIN_NURSE = 1, MIN_DOCTOR = 1;  // roster coverage warning per shift

    function $(id) { return document.getElementById(id); }
    function esc(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }
    function load(k, d) { try { return JSON.parse(CureSyncDB.getItem(k)) || d; } catch (e) { return d; } }
    function put(k, v) { CureSyncDB.setItem(k, JSON.stringify(v)); }
    function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
    function addDays(s, n) { var d = new Date(s + "T00:00:00"); d.setDate(d.getDate() + n); return iso(d); }
    function shift(id) { return SHIFTS.filter(function (s) { return s.id === id; })[0]; }
    function t(ms) { return ms ? new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"; }
    function monday(d) { var x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return iso(x); }
    function hm(str) { var p = String(str).split(":"); return (Number(p[0]) * 60 + Number(p[1])) * 60000; }
    function hmStr(ms) { if (!ms) return ""; var d = new Date(ms); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
    function inr(n) { return "₹" + Math.round(n).toLocaleString("en-IN"); }
    function toast(m) {
        var x = document.createElement("div");
        x.className = "toast"; x.setAttribute("role", "status"); x.textContent = m;
        document.body.appendChild(x);
        setTimeout(function () { if (x.parentNode) x.parentNode.removeChild(x); }, 3200);
    }

    var today = iso(new Date());
    var staff = load("hmsStaff", null), roster = load("hmsRoster", null), att = load("hmsAttendance", []);
    var locked = load("hmsPayLock", {});
    var editingId = null, editKey = null, curRows = [];

    if (!staff) {
        var names = [["Dr. Ananya Sharma", "Doctor", "Cardiology", 90000], ["Dr. Rahul Mehta", "Doctor", "Orthopaedics", 95000],
            ["Meera Nair", "Nurse", "ICU", 40000], ["Sunil Verma", "Nurse", "General", 38000],
            ["Pooja Singh", "Lab Tech", "Pathology", 32000], ["Amit Kumar", "Pharmacist", "Pharmacy", 35000]];
        staff = names.map(function (n, i) { return { id: "S" + (i + 1), name: n[0], role: n[1], dept: n[2], salary: n[3], active: true }; });
        roster = {};
        var mon = monday(new Date());
        staff.forEach(function (s, i) {
            for (var d = 0; d < 6; d++) roster[addDays(mon, d) + "|" + s.id] = ["M", "E", "N"][i % 3];
        });
        put("hmsStaff", staff); put("hmsRoster", roster);
    }
    function isActive(s) { return s.active !== false; }
    function activeStaff() { return staff.filter(isActive); }
    function staffById(id) { return staff.filter(function (s) { return s.id === id; })[0]; }

    // ---------- derived status for one staff member on one date ----------
    function record(sid, date) { return att.filter(function (a) { return a.staffId === sid && a.date === date; })[0]; }
    function statusOf(sid, date) {
        var sh = shift(roster[date + "|" + sid]); if (!sh) return null;
        var r = record(sid, date); if (r) return r.status;
        var startMs = new Date(date + "T00:00:00").getTime() + sh.start * 3600000;
        return Date.now() > startMs + 2 * 3600000 ? "absent" : "scheduled";
    }

    // ---------- tabs ----------
    $("tabs").addEventListener("click", function (e) {
        var p = e.target.getAttribute("data-p"); if (!p) return;
        document.querySelectorAll(".tab").forEach(function (b) { b.classList.toggle("on", b === e.target); });
        document.querySelectorAll(".pane").forEach(function (x) { x.classList.toggle("on", x.id === p); });
        renderAll();
    });

    // ---------- staff ----------
    function resetForm() {
        editingId = null;
        ["sName", "sDept", "sSal", "sPhone", "sJoin"].forEach(function (i) { $(i).value = ""; });
        $("sRole").selectedIndex = 0;
        $("sAdd").textContent = "Add"; $("sCancel").hidden = true; $("sFormTitle").textContent = "Add staff member";
    }
    function renderStaff() {
        $("sBody").innerHTML = staff.map(function (s) {
            var on = isActive(s);
            var btns = '<button class="hbtn alt sm" data-edit="' + s.id + '">Edit</button> ' +
                (on ? '<button class="hbtn red sm" data-off="' + s.id + '">Deactivate</button>' : '<button class="hbtn sm" data-on="' + s.id + '">Reactivate</button>');
            return "<tr" + (on ? "" : ' style="opacity:.55"') + '><td><span class="av">' + esc(s.name.replace(/^Dr\. /, "").charAt(0)) + "</span>" + esc(s.name) +
                '</td><td><span class="role">' + esc(s.role) + "</span></td><td>" + esc(s.dept) + "</td><td>" + esc(s.phone || "—") + "</td><td>" + esc(s.joined || "—") +
                "</td><td>" + inr(s.salary) + '</td><td><span class="tag ' + (on ? "present" : "absent") + '">' + (on ? "active" : "inactive") + "</span></td><td>" + btns + "</td></tr>";
        }).join("");
    }
    $("sAdd").addEventListener("click", function () {
        var n = $("sName").value.trim(), sal = Number($("sSal").value);
        if (!n || !(sal > 0)) { alert("Enter a name and a salary greater than 0"); return; }
        var vals = { name: n, role: $("sRole").value, dept: $("sDept").value.trim() || "—", salary: sal, phone: $("sPhone").value.trim(), joined: $("sJoin").value };
        if (editingId) {
            var s = staffById(editingId);
            if (s) { for (var k in vals) s[k] = vals[k]; toast("Saved. Salary changes apply to months not yet finalised."); }
        } else {
            var next = staff.reduce(function (m, s2) { return Math.max(m, Number(s2.id.slice(1))); }, 0) + 1;
            vals.id = "S" + next; vals.active = true; staff.push(vals);
        }
        put("hmsStaff", staff); resetForm(); renderAll();
    });
    $("sCancel").addEventListener("click", resetForm);
    $("sBody").addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        var ed = b.getAttribute("data-edit"), off = b.getAttribute("data-off"), on = b.getAttribute("data-on");
        if (ed) {
            var s = staffById(ed); if (!s) return;
            editingId = ed; $("sName").value = s.name; $("sRole").value = s.role; $("sDept").value = s.dept === "—" ? "" : s.dept;
            $("sSal").value = s.salary; $("sPhone").value = s.phone || ""; $("sJoin").value = s.joined || "";
            $("sAdd").textContent = "Save changes"; $("sCancel").hidden = false; $("sFormTitle").textContent = "Edit " + s.name;
            window.scrollTo({ top: 0, behavior: "smooth" });
        } else if (off) {
            if (!confirm("Deactivate this staff member? They leave the roster and attendance, but past records and payroll are kept.")) return;
            staffById(off).active = false; put("hmsStaff", staff); renderAll();
        } else if (on) {
            staffById(on).active = true; put("hmsStaff", staff); renderAll();
        }
    });

    // ---------- roster ----------
    $("rDate").value = monday(new Date());
    function weekStart() { return $("rDate").value || monday(new Date()); }
    function shiftsInWeek(sid, anyDate, skipKey) {
        var mon = monday(new Date(anyDate + "T00:00:00")), n = 0;
        for (var i = 0; i < 7; i++) { var k = addDays(mon, i) + "|" + sid; if (k !== skipKey && roster[k]) n++; }
        return n;
    }
    function violatesRest(date, sid, v) {
        var prev = roster[addDays(date, -1) + "|" + sid], next = roster[addDays(date, 1) + "|" + sid];
        return (v === "M" && prev === "N") || (v === "N" && next === "M");
    }
    function renderRoster() {
        var start = weekStart(), days = [], i;
        for (i = 0; i < 7; i++) days.push(addDays(start, i));
        var dayHead = days.map(function (d) { return "<th>" + new Date(d + "T00:00:00").toLocaleDateString([], { weekday: "short", day: "numeric" }) + "</th>"; }).join("");
        var rows = activeStaff().map(function (s) {
            return "<tr><td>" + esc(s.name) + ' <small style="color:#7a80a3">' + esc(s.role) + "</small></td>" + days.map(function (d) {
                var cur = roster[d + "|" + s.id] || "";
                return '<td><select data-k="' + d + "|" + s.id + '"><option value="">Off</option>' + SHIFTS.map(function (sh) {
                    return '<option value="' + sh.id + '"' + (cur === sh.id ? " selected" : "") + ">" + sh.name + "</option>";
                }).join("") + "</select></td>";
            }).join("") + "</tr>";
        }).join("");
        $("rTable").innerHTML = "<thead><tr><th>Staff</th>" + dayHead + "</tr></thead><tbody>" + rows + "</tbody>";

        // coverage: how many doctors / nurses are on each shift each day
        var cov = SHIFTS.map(function (sh) {
            return "<tr><th>" + sh.name + "</th>" + days.map(function (d) {
                var doc = 0, nur = 0, oth = 0;
                activeStaff().forEach(function (s) {
                    if (roster[d + "|" + s.id] !== sh.id) return;
                    if (s.role === "Doctor") doc++; else if (s.role === "Nurse") nur++; else oth++;
                });
                var cls = nur < MIN_NURSE ? "cov bad" : doc < MIN_DOCTOR ? "cov warn" : "cov ok";
                return '<td class="' + cls + '">Dr ' + doc + "<br>Nurse " + nur + (oth ? "<br>+" + oth + " other" : "") + "</td>";
            }).join("") + "</tr>";
        }).join("");
        $("rCover").innerHTML = "<thead><tr><th>Coverage</th>" + dayHead + "</tr></thead><tbody>" + cov + "</tbody>";
    }
    $("rDate").addEventListener("change", renderRoster);
    $("rTable").addEventListener("change", function (e) {
        var k = e.target.getAttribute("data-k"); if (!k) return;
        var v = e.target.value, p = k.split("|");
        if (v && violatesRest(p[0], p[1], v)) {
            alert("Not allowed: a night shift cannot be followed by a morning shift.");
            e.target.value = roster[k] || ""; return;
        }
        if (v && shiftsInWeek(p[1], p[0], k) >= MAX_WEEK_SHIFTS) {
            alert("Not allowed: that would be more than " + MAX_WEEK_SHIFTS + " shifts this week. Everyone needs a weekly off.");
            e.target.value = roster[k] || ""; return;
        }
        if (v) roster[k] = v; else delete roster[k];
        put("hmsRoster", roster); renderRoster();
    });
    $("rCopy").addEventListener("click", function () {
        var start = weekStart();
        if (!confirm("Replace this week's roster with last week's pattern?")) return;
        var skipped = 0, copied = 0;
        activeStaff().forEach(function (s) { for (var i = 0; i < 7; i++) delete roster[addDays(start, i) + "|" + s.id]; });
        activeStaff().forEach(function (s) {
            for (var i = 0; i < 7; i++) {
                var src = roster[addDays(start, i - 7) + "|" + s.id], dest = addDays(start, i);
                if (!src) continue;
                if (violatesRest(dest, s.id, src)) { skipped++; continue; }
                roster[dest + "|" + s.id] = src; copied++;
            }
        });
        put("hmsRoster", roster); renderRoster();
        toast("Copied " + copied + " shifts" + (skipped ? ", skipped " + skipped + " (night → morning rule)" : ""));
    });
    $("rClear").addEventListener("click", function () {
        var start = weekStart();
        if (!confirm("Clear every shift in the week starting " + start + "?")) return;
        activeStaff().forEach(function (s) { for (var i = 0; i < 7; i++) delete roster[addDays(start, i) + "|" + s.id]; });
        put("hmsRoster", roster); renderRoster();
    });

    // ---------- attendance & leave ----------
    $("aDate").value = today;
    function renderAtt() {
        var date = $("aDate").value || today, html = "";
        activeStaff().forEach(function (s) {
            var sh = shift(roster[date + "|" + s.id]); if (!sh) return;
            var r = record(s.id, date), st = statusOf(s.id, date), key = s.id + "|" + date, btn = "", inCell, outCell;
            var label = st.replace("_", " ") + (r && r.leave === "unpaid" ? " (unpaid leave)" : st === "leave" ? " (paid)" : "");
            if (editKey === key) {
                inCell = '<input type="time" id="eIn" value="' + hmStr(r && r.in) + '">';
                outCell = '<input type="time" id="eOut" value="' + hmStr(r && r.out) + '">';
                btn = '<button class="hbtn sm" data-save="' + s.id + '">Save</button> <button class="hbtn alt sm" data-cancel="1">Cancel</button>';
            } else {
                inCell = t(r && r.in) + (r && r.late ? " (" + r.late + " min late)" : "");
                outCell = t(r && r.out);
                if (!r && date === today) btn += '<button class="hbtn sm" data-in="' + s.id + '">Check in</button> ';
                if (r && r.in && !r.out && date === today) btn += '<button class="hbtn alt sm" data-out="' + s.id + '">Check out</button> ';
                if (date <= today && (!r || r.in)) btn += '<button class="hbtn alt sm" data-edit="' + s.id + '">' + (r ? "Edit times" : "Enter times") + "</button> ";
                if (!r) btn += '<button class="hbtn alt sm" data-leave="' + s.id + '|paid">Paid leave</button> <button class="hbtn alt sm" data-leave="' + s.id + '|unpaid">Unpaid leave</button>';
                if (r) btn += '<button class="hbtn red sm" data-undo="' + s.id + '">Undo</button>';
            }
            html += "<tr><td>" + esc(s.name) + "</td><td>" + sh.name + "</td><td>" + inCell + "</td><td>" + outCell + "</td><td>" + (r && r.worked != null ? r.worked + " h" : "—") +
                "</td><td>" + (r && r.ot ? r.ot + " h" : "—") + '</td><td><span class="tag ' + st + '">' + esc(label) + "</span></td><td>" + btn + "</td></tr>";
        });
        $("aBody").innerHTML = html || '<tr><td colspan="8">Nobody is rostered on this date.</td></tr>';
    }
    function applyTimes(sid, date, inStr, outStr) {
        var sh = shift(roster[date + "|" + sid]); if (!sh) return false;
        if (!inStr) { alert("Enter the check-in time."); return false; }
        var base = new Date(date + "T00:00:00").getTime(), startMs = base + sh.start * 3600000;
        var inMs = base + hm(inStr); if (inMs < startMs - 12 * 3600000) inMs += 864e5;      // night shift arrivals after midnight
        var outMs = null; if (outStr) { outMs = base + hm(outStr); while (outMs <= inMs) outMs += 864e5; }
        var worked = outMs ? +((outMs - inMs) / 3600000).toFixed(2) : null;
        if (worked != null && worked > 20) { alert("That is " + worked + " hours — please check the times."); return false; }
        var late = Math.max(0, Math.floor((inMs - startMs) / 60000) - GRACE);
        var r = record(sid, date); if (!r) { r = { staffId: sid, date: date }; att.push(r); }
        delete r.leave;
        r.in = inMs; r.out = outMs; r.late = late; r.worked = worked;
        r.ot = worked != null ? +Math.max(0, worked - sh.len).toFixed(2) : 0;
        r.status = worked != null && worked < sh.len / 2 ? "half_day" : late > 0 ? "late" : "present";
        return true;
    }
    $("aDate").addEventListener("change", function () { editKey = null; renderAtt(); });
    $("aBody").addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        var date = $("aDate").value || today;
        var sin = b.getAttribute("data-in"), sout = b.getAttribute("data-out"), ed = b.getAttribute("data-edit"), sv = b.getAttribute("data-save"),
            lv = b.getAttribute("data-leave"), un = b.getAttribute("data-undo");
        if (sin) {
            if (record(sin, today)) return;
            var sh = shift(roster[today + "|" + sin]);
            var startMs = new Date(today + "T00:00:00").getTime() + sh.start * 3600000;
            var late = Math.max(0, Math.floor((Date.now() - startMs) / 60000) - GRACE);
            att.push({ staffId: sin, date: today, in: Date.now(), out: null, late: late, worked: null, ot: 0, status: late > 0 ? "late" : "present" });
        } else if (sout) {
            var r = record(sout, today), s2 = shift(roster[today + "|" + sout]);
            r.out = Date.now(); r.worked = +((r.out - r.in) / 3600000).toFixed(2);
            r.ot = +Math.max(0, r.worked - s2.len).toFixed(2);
            r.status = r.worked < s2.len / 2 ? "half_day" : (r.late > 0 ? "late" : "present");
        } else if (ed) { editKey = ed + "|" + date; renderAtt(); return; }
        else if (b.getAttribute("data-cancel")) { editKey = null; renderAtt(); return; }
        else if (sv) { if (!applyTimes(sv, date, $("eIn").value, $("eOut").value)) return; editKey = null; }
        else if (lv) {
            var p = lv.split("|");
            att.push({ staffId: p[0], date: date, in: null, out: null, late: 0, worked: null, ot: 0, status: p[1] === "paid" ? "leave" : "absent", leave: p[1] });
        } else if (un) {
            if (!confirm("Remove this attendance entry?")) return;
            att = att.filter(function (a) { return !(a.staffId === un && a.date === date); });
        } else return;
        put("hmsAttendance", att); renderAtt(); renderPay();
    });

    // ---------- payroll ----------
    $("pMonth").value = today.slice(0, 7);
    function computeRows(m) {
        var y = Number(m.slice(0, 4)), mo = Number(m.slice(5)), rows = [];
        staff.forEach(function (s) {
            var rostered = Object.keys(roster).some(function (k) { return k.indexOf(m) === 0 && k.split("|")[1] === s.id; });
            if (!isActive(s) && !rostered) return;
            var present = 0, leave = 0, half = 0, absent = 0, late = 0, ot = 0;
            for (var d = 1; d <= 31; d++) {
                var date = m + "-" + ("0" + d).slice(-2);
                if (iso(new Date(y, mo - 1, d)) !== date || date > today) continue;
                var st = statusOf(s.id, date); if (!st || st === "scheduled") continue;
                var r = record(s.id, date);
                if (st === "absent") absent++; else if (st === "half_day") half++; else if (st === "leave") leave++; else present++;
                if (r && r.late > 0) late++;
                if (r) ot += r.ot || 0;
            }
            var perDay = s.salary / WORK_DAYS, hourly = perDay / 8;
            var dAbs = perDay * absent, dHalf = perDay * 0.5 * half, dLate = perDay * 0.5 * Math.floor(late / 3), otPay = ot * hourly * 1.5;
            var net = Math.max(0, Math.round(s.salary - dAbs - dHalf - dLate + otPay));
            rows.push({ id: s.id, name: s.name, role: s.role, salary: s.salary, present: present, leave: leave, half: half, absent: absent, late: late, ot: +ot.toFixed(1),
                dAbs: Math.round(dAbs), dHalf: Math.round(dHalf), dLate: Math.round(dLate), otPay: Math.round(otPay), net: net });
        });
        return rows;
    }
    function renderPay() {
        var m = $("pMonth").value || today.slice(0, 7), snap = locked[m];
        curRows = snap ? snap.rows : computeRows(m);
        $("pState").innerHTML = snap ? '<span class="tag present">Finalised ' + new Date(snap.at).toLocaleDateString() + "</span>" : '<span class="tag scheduled">Draft — recalculates live</span>';
        $("pFin").hidden = !!snap; $("pReopen").hidden = !snap;
        $("pBody").innerHTML = curRows.map(function (r) {
            return "<tr><td>" + esc(r.name) + "</td><td>" + r.present + "</td><td>" + r.leave + "</td><td>" + r.half + "</td><td>" + r.absent + "</td><td>" + r.late + "</td><td>" +
                r.ot.toFixed(1) + "</td><td><b>" + inr(r.net) + '</b></td><td><button class="hbtn alt sm" data-slip="' + r.id + '">Payslip</button></td></tr>';
        }).join("") || '<tr><td colspan="9">No staff data for this month.</td></tr>';
    }
    $("pMonth").addEventListener("change", renderPay);
    $("pFin").addEventListener("click", function () {
        var m = $("pMonth").value || today.slice(0, 7);
        if (m >= today.slice(0, 7) && !confirm("This month isn't over yet. Finalise anyway? Later attendance changes won't affect it.")) return;
        locked[m] = { at: Date.now(), rows: computeRows(m) }; put("hmsPayLock", locked); renderPay(); toast("Payroll for " + m + " finalised");
    });
    $("pReopen").addEventListener("click", function () {
        var m = $("pMonth").value || today.slice(0, 7);
        if (!confirm("Reopen " + m + "? It will recalculate from current salaries and attendance.")) return;
        delete locked[m]; put("hmsPayLock", locked); renderPay();
    });
    $("pCsv").addEventListener("click", function () {
        var m = $("pMonth").value || today.slice(0, 7);
        var head = ["Staff", "Role", "Present", "Paid leave", "Half days", "Absent", "Late marks", "OT hrs", "Base salary", "Absent deduction", "Half-day deduction", "Late deduction", "OT pay", "Net salary"];
        var lines = [head].concat(curRows.map(function (r) { return [r.name, r.role, r.present, r.leave, r.half, r.absent, r.late, r.ot, r.salary, r.dAbs, r.dHalf, r.dLate, r.otPay, r.net]; }));
        var csv = lines.map(function (l) { return l.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(","); }).join("\r\n");
        var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "payroll-" + m + ".csv";
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
    });
    $("pBody").addEventListener("click", function (e) {
        var id = e.target.getAttribute("data-slip"); if (!id) return;
        var r = curRows.filter(function (x) { return x.id === id; })[0]; if (!r) return;
        var m = $("pMonth").value || today.slice(0, 7);
        var line = function (a, b) { return "<tr><td>" + a + '</td><td style="text-align:right">' + b + "</td></tr>"; };
        var w = window.open("", "_blank"); if (!w) { alert("Allow pop-ups to print the payslip."); return; }
        w.document.write("<!DOCTYPE html><html><head><title>Payslip</title><style>body{font-family:Arial,sans-serif;max-width:520px;margin:30px auto;color:#111}table{width:100%;border-collapse:collapse}td{padding:7px 4px;border-bottom:1px solid #ddd}h2{margin:0}.sub{color:#555;margin:2px 0 18px}</style></head><body>" +
            "<h2>CureSync — Payslip</h2><p class=\"sub\">" + esc(r.name) + " · " + esc(r.role) + " · " + m + "</p><table>" +
            line("Base salary", inr(r.salary)) + line("Present days / paid leave", r.present + " / " + r.leave) + line("Absent days", r.absent + " (−" + inr(r.dAbs) + ")") +
            line("Half days", r.half + " (−" + inr(r.dHalf) + ")") + line("Late marks", r.late + " (−" + inr(r.dLate) + ")") + line("Overtime " + r.ot + " h", "+" + inr(r.otPay)) +
            line("<b>Net salary</b>", "<b>" + inr(r.net) + "</b>") + "</table><script>window.print()<\/script></body></html>");
        w.document.close();
    });

    function renderAll() { renderStaff(); renderRoster(); renderAtt(); renderPay(); }
    window.addEventListener("storage", function () {
        staff = load("hmsStaff", staff); roster = load("hmsRoster", roster); att = load("hmsAttendance", att); locked = load("hmsPayLock", locked); renderAll();
    });
    renderAll();
})();
