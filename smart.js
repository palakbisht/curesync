// CureSync — Smart visit assistant (patient page): wait estimate, "leave now" alert, QR check-in, symptom helper.
(function () {
  var Q = window.CureSyncQueue; if (!Q) return;
  // Doctor -> specialty comes from the shared directory in queue.js (same list the booking form uses).
  var DEP = {}; (Q.DOCTORS || []).forEach(function (d) { DEP[d.name] = d.spec; });
  // Only symptoms that map to a specialty we actually have (Cardiology, Orthopaedics, Paediatrics).
  var SYM = [["Chest pain", "Cardiology"], ["Breathlessness", "Cardiology"], ["Palpitations", "Cardiology"], ["High blood pressure", "Cardiology"],
    ["Knee or joint pain", "Orthopaedics"], ["Back or neck pain", "Orthopaedics"], ["Shoulder pain", "Orthopaedics"], ["Fracture or sprain", "Orthopaedics"],
    ["Child has fever", "Paediatrics"], ["Child has cough or cold", "Paediatrics"], ["Baby or child check-up", "Paediatrics"], ["Vaccination", "Paediatrics"]];
  var RED = ["Chest pain", "Breathlessness"];
  var css = document.createElement("style");
  css.textContent = ".smart{background:#fff;border-radius:16px;padding:18px 20px;margin:16px 35px 20px 285px;box-shadow:0 4px 18px rgba(22,29,69,.08);border:1px solid #e9ebf7}" +
    ".smart h4{margin:0 0 10px;font-family:var(--font-display,Sora,sans-serif);color:var(--brand-900)}.smart .big{font-size:26px;font-weight:700;color:var(--brand-700)}" +
    ".smart .leave{margin:10px 0;padding:10px 14px;border-radius:10px;background:var(--brand-50);color:var(--brand-700);font-weight:600}.smart .leave.now{background:#fee5e5;color:#a12121}" +
    ".smart input{padding:7px 10px;border:1px solid #d5d9ee;border-radius:8px;width:80px}.smart button,.symp button{border:0;border-radius:8px;padding:7px 12px;cursor:pointer;background:var(--brand-100);color:var(--brand-700);font-weight:600;margin:3px 4px 3px 0}" +
    ".symp{background:var(--brand-50);border-radius:12px;padding:12px;margin:6px 0 12px}.symp button.on{background:var(--brand-500);color:#fff}.symp .warn{color:#a12121;font-weight:600;margin-top:8px}.symp .res{margin-top:8px;font-size:14px}" +
    "@media (max-width:800px){.smart{margin-left:245px}}@media (max-width:600px){.smart{margin-left:100px;margin-right:20px}}";
  document.head.appendChild(css);

  function me() { var u = Q.getLoggedInUser(); return u && u.role === "patient" ? u : null; }
  function sameDoc(a, b) { return Q.normalizeDoctorName(a) === Q.normalizeDoctorName(b); }
  function avgMin(doc) {
    var t = 0, c = 0;
    Q.loadAppointments().forEach(function (a) { if (sameDoc(a.doctor, doc) && a.status === "completed" && a.startedAt && a.completedAt) { t += a.completedAt - a.startedAt; c++; } });
    return Math.min(60, Math.max(2, c ? t / c / 60000 : 10)); // default 10 min until real history exists
  }
  function estimate(a) {
    var q = Q.sortByQueueOrder(Q.loadAppointments().filter(function (x) { return sameDoc(x.doctor, a.doctor) && Q.isActiveStatus(x.status); }));
    var ahead = Math.max(0, q.findIndex(function (x) { return x.id === a.id; }));
    return { ahead: ahead, wait: Math.round(ahead * avgMin(a.doctor)) };
  }

  // ---------- smart card under the appointment card ----------
  var sc = document.getElementById("scheduleCard"), card = document.createElement("div"), shownQR = "";
  card.className = "smart"; card.style.display = "none";
  card.innerHTML = '<h4>Smart visit assistant</h4><div class="big" id="sWait"></div><div id="sSub"></div><div class="leave" id="sLeave"></div>' +
    '<div>Travel time to hospital: <input id="sTravel" type="number" min="0" placeholder="min"> <button id="sSave">Save</button><button id="sNotif">Enable alerts</button></div>' +
    '<div style="margin-top:12px;display:flex;gap:14px;align-items:center"><div id="sQR"></div><div id="sArr"></div></div>';
  if (sc && sc.parentNode) sc.parentNode.insertBefore(card, sc.nextSibling);
  var $ = function (id) { return document.getElementById(id); };

  function update() {
    var u = me(), a = u && Q.getPatientAppointment(Q.getPatientKey(u));
    if (!a) { card.style.display = "none"; return; }
    card.style.display = "block";
    var e = estimate(a), tk = "travel_" + Q.getPatientKey(u), trav = +CureSyncDB.getItem(tk) || 0;
    $("sWait").textContent = e.ahead === 0 ? "You're next" : "About " + e.wait + " min wait";
    $("sSub").textContent = e.ahead + " patient(s) ahead of you · Token " + a.token;
    var L = $("sLeave"), buffer = 10;
    if (!trav) { L.className = "leave"; L.textContent = "Enter your travel time to get a “leave now” alert."; }
    else if (e.wait <= trav + buffer) {
      L.className = "leave now"; L.textContent = "🚗 Time to leave now! About " + e.wait + " min wait, " + trav + " min travel.";
      var nk = "notified_" + a.id;
      if (window.Notification && Notification.permission === "granted" && !CureSyncDB.getItem(nk)) { CureSyncDB.setItem(nk, "1"); new Notification("CureSync: leave now", { body: "Token " + a.token + " will be called in about " + e.wait + " min." }); }
    } else { L.className = "leave"; L.textContent = "Leave in about " + (e.wait - trav - buffer) + " min."; }
    $("sArr").innerHTML = a.arrivedAt ? "✅ <b>Checked in</b> at " + new Date(a.arrivedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Show this QR at reception to check in.";
    if (shownQR !== a.id && window.QRCode) { $("sQR").innerHTML = ""; new QRCode($("sQR"), { text: "CS:" + a.id, width: 110, height: 110 }); shownQR = a.id; }
    if (!$("sTravel").dataset.set) { $("sTravel").value = trav || ""; $("sTravel").dataset.set = "1"; }
  }
  $("sSave").onclick = function () { var u = me(); if (u) { CureSyncDB.setItem("travel_" + Q.getPatientKey(u), +$("sTravel").value || 0); update(); } };
  $("sNotif").onclick = function () { if (window.Notification) Notification.requestPermission(); };
  window.addEventListener("storage", update); setInterval(update, 15000); update();
  document.addEventListener("click", function () { setTimeout(update, 400); });

  // ---------- symptom-to-doctor helper inside the booking form ----------
  var sel = $("appointmentDoctor");
  if (sel) {
    var p = document.createElement("div"), chosen = [];
    p.className = "symp";
    p.innerHTML = "<b>Not sure which doctor? Pick your symptoms</b><br>" + SYM.map(function (s) { return '<button type="button">' + s[0] + "</button>"; }).join("") + '<div class="res"></div>';
    sel.parentNode.insertBefore(p, sel);
    p.addEventListener("click", function (e) {
      if (e.target.tagName !== "BUTTON") return;
      if (e.target.dataset.doc) { sel.value = e.target.dataset.doc; sel.dispatchEvent(new Event("change", { bubbles: true })); return; }
      var s = e.target.textContent, i = chosen.indexOf(s); if (i < 0) chosen.push(s); else chosen.splice(i, 1);
      e.target.classList.toggle("on");
      var score = {}; chosen.forEach(function (x) { var d = SYM.filter(function (y) { return y[0] === x; })[0][1]; score[d] = (score[d] || 0) + 1; });
      var best = Object.keys(score).sort(function (a, b) { return score[b] - score[a]; })[0], res = p.querySelector(".res");
      if (!best) { res.innerHTML = ""; return; }
      var docs = Object.keys(DEP).filter(function (d) { return DEP[d] === best; });
      res.innerHTML = "Suggested department: <b>" + best + "</b><br>" + (docs.length ? docs.map(function (d) { return '<button type="button" data-doc="' + d + '">Choose ' + d + "</button>"; }).join("")
        : "No " + best + " specialist is listed yet. Please ask reception for advice.") +
        (chosen.some(function (x) { return RED.indexOf(x) >= 0; }) ? '<div class="warn">⚠ If this is severe or sudden, go to the Emergency ward now instead of booking.</div>' : "") +
        '<div style="font-size:12px;color:#667;margin-top:6px">Guidance only, not medical advice.</div>';
    });
  }
})();
