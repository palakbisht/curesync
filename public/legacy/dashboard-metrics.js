// CureSync dashboard: database-derived KPI cards and working month calendar.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function read(key, fallback) {
    try { var value = JSON.parse(CureSyncDB.getItem(key)); return value == null ? fallback : value; }
    catch (_) { return fallback; }
  }
  function dayKey(date) { return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0"); }
  function safeName(value) { return String(value || "").trim().toLowerCase(); }
  function refreshMetrics() {
    var appointments = read("appointments", []);
    var staff = read("hmsStaff", []);
    var bedHistory = read("hmsBedHistory", []);
    var bills = read("hmsBills", []);
    var patients = Object.create(null), doctors = Object.create(null);
    appointments.forEach(function (a) { if (a && a.name) patients[safeName(a.name)] = 1; if (a && a.doctor) doctors[safeName(a.doctor)] = 1; });
    bedHistory.forEach(function (h) { if (h && h.patient) patients[safeName(h.patient)] = 1; });
    bills.forEach(function (b) { if (b && b.patient) patients[safeName(b.patient)] = 1; });
    staff.forEach(function (s) { if (s && String(s.role || "").toLowerCase() === "doctor" && s.active !== false && s.name) doctors[safeName(s.name)] = 1; });
    var completed = appointments.filter(function (a) { return a && a.status === "completed"; }).length;
    if ($("totalAppointments")) $("totalAppointments").textContent = appointments.length;
    if ($("totalPatients")) $("totalPatients").textContent = Object.keys(patients).filter(Boolean).length;
    if ($("totaldoctors")) $("totaldoctors").textContent = Object.keys(doctors).filter(Boolean).length;
    if ($("totalConsultations")) $("totalConsultations").textContent = completed;
    document.querySelectorAll("#dashStats .trend").forEach(function (el) { el.textContent = "Live database records"; });
  }

  var popup = $("calendarPopup"), current = new Date(), selected = dayKey(new Date());
  current.setDate(1);
  if ($("currentDate")) $("currentDate").textContent = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  function renderCalendar() {
    if (!popup) return;
    var appointments = read("appointments", []);
    var year = current.getFullYear(), month = current.getMonth();
    var first = new Date(year, month, 1), start = (first.getDay() + 6) % 7;
    var count = new Date(year, month + 1, 0).getDate();
    var byDay = Object.create(null);
    appointments.forEach(function (a) { if (a && a.date && a.status !== "cancelled") byDay[a.date] = (byDay[a.date] || 0) + 1; });
    var cells = [];
    for (var i = 0; i < start; i++) cells.push('<span class="cs-cal-empty"></span>');
    for (var d = 1; d <= count; d++) {
      var date = dayKey(new Date(year, month, d));
      cells.push('<button type="button" class="cs-cal-day' + (date === selected ? ' selected' : '') + '" data-date="' + date + '">' + d + (byDay[date] ? '<i title="' + byDay[date] + ' appointment(s)"></i>' : '') + '</button>');
    }
    var selectedItems = appointments.filter(function (a) { return a && (a.date || dayKey(new Date(a.createdAt || Date.now()))) === selected; });
    popup.innerHTML = '<div class="cs-cal-head"><button type="button" data-month="-1" aria-label="Previous month">‹</button><strong>' + current.toLocaleDateString([], { month: "long", year: "numeric" }) + '</strong><button type="button" data-month="1" aria-label="Next month">›</button></div>' +
      '<div class="cs-cal-grid cs-cal-week">' + ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(function (x) { return '<span>' + x + '</span>'; }).join("") + '</div>' +
      '<div class="cs-cal-grid">' + cells.join("") + '</div>' +
      '<div class="cs-cal-detail"><strong>Appointments · ' + selected + '</strong>' + (selectedItems.length ? selectedItems.map(function (a) { return '<div><b>' + escapeHtml(a.time || "Time not set") + '</b> · ' + escapeHtml(a.name || "Patient") + ' — ' + escapeHtml(a.doctor || "Doctor") + '<small>' + escapeHtml(a.reason || a.status || "Appointment") + '</small></div>'; }).join("") : '<p>No appointments scheduled for this date.</p>') + '</div>';
  }
  function escapeHtml(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }
  if (popup) {
    popup.addEventListener("click", function (event) {
      var monthButton = event.target.closest("[data-month]");
      var dayButton = event.target.closest("[data-date]");
      if (monthButton) { current.setMonth(current.getMonth() + Number(monthButton.getAttribute("data-month"))); renderCalendar(); }
      if (dayButton) { selected = dayButton.getAttribute("data-date"); renderCalendar(); }
    });
    popup.hidden = true;
    var calendar = document.querySelector(".calendar");
    if (calendar) {
      calendar.setAttribute("role", "button"); calendar.setAttribute("tabindex", "0"); calendar.setAttribute("aria-expanded", "false");
      calendar.addEventListener("click", function (event) {
        if (event.target.closest("#calendarPopup")) return;
        popup.hidden = !popup.hidden; calendar.setAttribute("aria-expanded", String(!popup.hidden)); if (!popup.hidden) renderCalendar();
      });
      calendar.addEventListener("keydown", function (event) { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); popup.hidden = !popup.hidden; calendar.setAttribute("aria-expanded", String(!popup.hidden)); if (!popup.hidden) renderCalendar(); } });
    }
  }
  refreshMetrics();
  window.addEventListener("storage", refreshMetrics);
  window.addEventListener("curesync-db-change", refreshMetrics);
  window.setInterval(refreshMetrics, 4000);
})();
