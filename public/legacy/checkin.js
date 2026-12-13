// CureSync — reception QR check-in
(function () {
  var Q = window.CureSyncQueue, out = document.getElementById("out"), scanner = null;
  function show(a, ref) {
    out.className = "box";
    out.innerHTML = a ? '✅ <b>' + (a.patientName || a.name || a.patient || "Patient") + "</b> checked in<br>Token " + a.token + " · " + a.doctor + " · " + a.status
      : "❌ No active appointment found for “" + ref + "”. It may be cancelled or completed.";
  }
  function process(text) {
    // Patient QR is a compact receipt. Extract its token so the existing
    // reception check-in flow validates the same booking as manual entry.
    var match = String(text || "").match(/(?:^|\n)Token:\s*([^\r\n]+)/i);
    var token = match ? match[1].trim() : String(text || "").trim();
    show(Q.markArrived(token), token);
  }
  document.getElementById("go").onclick = function () { var v = document.getElementById("manual").value; if (v.trim()) process(v); };
  document.getElementById("cam").onclick = function () {
    if (!window.Html5Qrcode) { out.textContent = "Scanner library not loaded (check internet)."; return; }
    if (scanner) return; scanner = new Html5Qrcode("reader");
    scanner.start({ facingMode: "environment" }, { fps: 10, qrbox: 220 }, function (t) { process(t); }).catch(function (e) { scanner = null; out.textContent = "Camera unavailable: " + e + " (use https or localhost, or type the token)."; });
  };
})();
