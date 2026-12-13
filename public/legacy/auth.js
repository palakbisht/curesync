// =====================================================================
// CureSync — Page guard (role based access)
// =====================================================================
// <body data-allow="..."> lists which roles may open a page.
//   patient       -> patient.html only
//   doctor        -> doctor.html only
//   receptionist  -> every page (dashboard, patient, doctor)
//   not logged in -> back to index.html (landing / booking page)
// NOTE: front-end demo only. Real security needs a server.
(function () {
    var user = null;
    try { user = JSON.parse(sessionStorage.getItem("loggedInUser")); } catch (e) {}

    var allow = (document.body.getAttribute("data-allow") || "")
        .split(",").map(function (r) { return r.trim(); }).filter(Boolean);

    var role = user && user.role ? String(user.role).toLowerCase() : "";

    function homeFor(r) {
        return r === "patient" ? "patient.html" : r === "doctor" ? "doctor.html" : "dashboard.html";
    }

    if (!user || (allow.length && allow.indexOf(role) === -1)) {
        window.location.replace(!user ? "index.html" : homeFor(role));
        return;
    }

    function logout() {
        if (!confirm("Do you want to logout?")) { return; }
        sessionStorage.removeItem("loggedInUser");
        window.location.href = "index.html";
    }
    window.CureSyncLogout = logout;

    // Tag the sidebar with the active role so its navigation remains role-aware.
    document.querySelectorAll(".sidepanel").forEach(function (panel) {
        panel.setAttribute("data-role", role);
    });

    // Each role gets an explicit navigation allow-list.
    var hide = [];
    if (role === "doctor") { hide = ["dashboard.html", "patient.html", "beds.html", "staff.html", "billing.html", "checkin.html"]; }
    if (role === "patient") { hide = ["dashboard.html", "doctor.html", "beds.html", "staff.html", "billing.html", "checkin.html"]; }
    if (role === "receptionist") { hide = ["staff.html"]; }
    hide.forEach(function (h) {
        document.querySelectorAll('.sidepanel a[href="' + h + '"]').forEach(function (a) { a.style.display = "none"; });
    });

    // Clear any stale hard-coded active class, then mark only this page.
    var here = (window.location.pathname.split("/").pop() || "index.html");
    document.querySelectorAll(".sidepanel a[href]").forEach(function (link) {
        link.classList.remove("active");
        if (link.getAttribute("href") === here) link.classList.add("active");
    });

    // Receptionist / admin: open the waiting-room token board in a new tab
    if ((role === "receptionist" || role === "admin") && document.querySelector(".sidepanel")) {
        var tb = document.createElement("a");
        tb.href = "display.html";
        tb.target = "_blank";
        tb.className = "nav-items";
        tb.innerHTML = '<i class="fa-solid fa-tv"></i><span>Token Board</span>';
        document.querySelector(".sidepanel").appendChild(tb);
    }

    // Logout item in the sidebar
    var side = document.querySelector(".sidepanel");
    if (side) {
        var a = document.createElement("a");
        a.href = "#";
        a.className = "nav-items";
        a.innerHTML = '<i class="fa-solid fa-right-from-bracket"></i><span>Logout</span>';
        a.addEventListener("click", function (e) { e.preventDefault(); logout(); });
        side.appendChild(a);
    }

    // Doctor / patient pages: clicking the profile also logs out
    if (role === "doctor" || role === "patient") {
        var profile = document.querySelector(".profile");
        if (profile) { profile.style.cursor = "pointer"; profile.addEventListener("click", logout); }
    }
})();
