// CureSync — Dashboard bed occupancy strip. Reads the same "hmsBeds" data as beds.js
// and refreshes live when another tab changes it.
(function () {
    var el = document.getElementById("bedStrip");
    if (!el) return;
    function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function load(k) { try { return JSON.parse(CureSyncDB.getItem(k)); } catch (e) { return null; } }
    function critical(w, meta) { var t = (meta && meta[w] && meta[w].type) || ""; return /critical|emergency/i.test(t) || /icu|emergency/i.test(w); }

    function render() {
        var beds = load("hmsBeds"), meta = load("hmsWards") || {};
        if (!beds || !beds.length) {
            el.innerHTML = '<div class="bs-head"><strong><i class="fa-solid fa-bed"></i> Bed occupancy</strong><a href="beds.html">Set up beds &amp; wards →</a></div><span style="font-size:13px;color:#6b7194">No bed data yet.</span>';
            return;
        }
        var wards = [], by = {};
        beds.forEach(function (b) { if (!by[b.ward]) { by[b.ward] = []; wards.push(b.ward); } by[b.ward].push(b); });
        var occ = beds.filter(function (b) { return b.status === "occupied"; }).length;
        var free = beds.filter(function (b) { return b.status === "available"; }).length;
        var alerts = [];
        var chips = wards.map(function (w) {
            var wb = by[w], o = wb.filter(function (b) { return b.status === "occupied"; }).length;
            var f = wb.filter(function (b) { return b.status === "available"; }).length;
            var pct = Math.round(o / wb.length * 100), cls = "";
            if (f === 0 && critical(w, meta)) { cls = "crit"; alerts.push({ c: "", t: "No free beds in " + w + "." }); }
            else if (pct >= 90) { cls = "warn"; alerts.push({ c: "warn", t: w + " is " + pct + "% occupied." }); }
            else if (f === 0) cls = "warn";
            return '<div class="bs-w ' + cls + '">' + esc(w) + ' ' + o + '/' + wb.length + '<small>' + f + ' free</small></div>';
        }).join("");
        el.innerHTML = '<div class="bs-head"><strong><i class="fa-solid fa-bed"></i> Bed occupancy — ' + Math.round(occ / beds.length * 100) + '% (' + free + ' free of ' + beds.length + ')</strong><a href="beds.html">Manage beds &amp; wards →</a></div>' +
            '<div class="bs-wards">' + chips + '</div>' +
            alerts.map(function (a) { return '<div class="bs-alert ' + a.c + '" role="alert">' + esc(a.t) + '</div>'; }).join("");
    }
    window.addEventListener("storage", function (e) { if (e.key === "hmsBeds" || e.key === "hmsWards" || e.key === null) render(); });
    render();
})();
