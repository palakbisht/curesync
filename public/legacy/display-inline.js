(function () {
    var Q = window.CureSyncQueue, AVG = 10;
    var BASE = [
        { n: "Dr. Ananya Sharma", s: "Cardiology" },
        { n: "Dr. Rahul Mehta", s: "Orthopaedics" },
        { n: "Dr. Priya Kapoor", s: "Paediatrics" }
    ];
    var last = {};
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

    function render() {
        var docs = BASE.slice();
        Q.loadAppointments().forEach(function (a) {
            var known = docs.some(function (d) { return Q.normalizeDoctorName(d.n) === Q.normalizeDoctorName(a.doctor); });
            if (!known) { docs.push({ n: a.doctor, s: "" }); }
        });
        var html = docs.map(function (d) {
            var q = Q.getDoctorQueue(d.n), cur = q[0], nxt = q[1];
            var changed = last[d.n] !== undefined && last[d.n] !== (cur ? cur.token : "");
            last[d.n] = cur ? cur.token : "";
            return '<div class="card' + (changed ? ' flash' : '') + '"><h3>' + esc(d.n) + '</h3><div class="sp">' + esc(d.s || "Consultation") + '</div>' +
                '<div class="lab">NOW SERVING</div><div class="now' + (cur ? '' : ' none') + '">' + (cur ? esc(cur.token) : '--') + '</div>' +
                '<div class="lab">NEXT</div><div class="next">' + (nxt ? esc(nxt.token) : '--') + '</div>' +
                '<div class="meta"><div><b>' + Math.max(q.length - 1, 0) + '</b>waiting</div><div><b>' + (q.length * AVG) + ' min</b>est. wait for a new booking</div></div></div>';
        }).join("");
        document.getElementById("grid").innerHTML = html;
        document.getElementById("upd").textContent = "Updated " + new Date().toLocaleTimeString();
    }
    function tick() { document.getElementById("clock").textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }
    render(); tick();
    setInterval(render, 3000); setInterval(tick, 1000);
    window.addEventListener("storage", render);
    document.getElementById("fs").onclick = function () {
        if (document.fullscreenElement) { document.exitFullscreen(); } else { document.documentElement.requestFullscreen(); }
    };
})();
