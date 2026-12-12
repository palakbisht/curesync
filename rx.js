// =========================================================
// CureSync — Prescription viewer / printer (shared)
// =========================================================
// CureSyncRx.show(appointment)  -> overlay with the prescription + Print button
// CureSyncRx.print(appointment) -> straight to the browser print dialog
// Used by doctor.html (drawer, consultation form) and patient.html.
// The doctor's private notes are never part of the prescription.

(function (window) {

    var Q = window.CureSyncQueue;

    function esc(v) {
        return String(v == null ? "" : v)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }

    var CSS =
        ".rx-sheet{font-family:Inter,'Segoe UI',Arial,sans-serif;color:#14163a;padding:28px 32px;max-width:720px;margin:0 auto;background:#fff}" +
        ".rx-head{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #29348f;padding-bottom:12px;margin-bottom:16px}" +
        ".rx-head h1{margin:0;font-size:22px;color:#29348f}.rx-head span{font-size:12px;color:#565a7d}" +
        ".rx-meta{display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;font-size:13px;margin-bottom:16px}" +
        ".rx-meta b{color:#565a7d;font-weight:600}" +
        ".rx-sheet h2{font-size:13px;margin:18px 0 6px;color:#29348f}" +
        ".rx-sheet table{width:100%;border-collapse:collapse;font-size:13px}" +
        ".rx-sheet th,.rx-sheet td{text-align:left;padding:7px 8px;border-bottom:1px solid #e7e8f5}" +
        ".rx-sheet th{background:#f2f3fe;font-size:12px}" +
        ".rx-sheet p{font-size:13px;line-height:1.5;margin:0;white-space:pre-wrap}" +
        ".rx-sign{margin-top:44px;text-align:right;font-size:13px}.rx-sign div{display:inline-block;border-top:1px solid #14163a;padding-top:6px;min-width:200px;text-align:center}";

    function whenText(a) {
        if (a.date) { return Q.formatDateDisplay(a.date); }
        return a.completedAt
            ? new Date(a.completedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
            : "";
    }

    function sheetHtml(a) {

        var rows = (a.prescription || []).map(function (r, i) {
            return "<tr><td>" + (i + 1) + "</td><td><b>" + esc(r.medicine) + "</b></td><td>" +
                esc(r.dosage || "—") + "</td><td>" + esc(r.duration || "—") + "</td></tr>";
        }).join("");

        return '<div class="rx-sheet">' +
            '<div class="rx-head"><h1>✚ CureSync Hospital</h1><span>Prescription</span></div>' +
            '<div class="rx-meta">' +
                "<div><b>Patient:</b> " + esc(a.name) + (a.age ? ", " + esc(a.age) + " yrs" : "") + "</div>" +
                "<div><b>Date:</b> " + esc(whenText(a)) + "</div>" +
                "<div><b>Doctor:</b> " + esc(a.doctor) + "</div>" +
                "<div><b>Token:</b> " + esc(a.token) + "</div>" +
            "</div>" +
            (a.diagnosis ? "<h2>Diagnosis</h2><p>" + esc(a.diagnosis) + "</p>" : "") +
            (rows
                ? "<h2>Medicines</h2><table><tr><th>#</th><th>Medicine</th><th>Dosage</th><th>Duration</th></tr>" + rows + "</table>"
                : "<h2>Medicines</h2><p>No medicines prescribed.</p>") +
            (a.advice ? "<h2>Advice</h2><p>" + esc(a.advice) + "</p>" : "") +
            (a.followUpDate ? "<h2>Follow-up</h2><p>Please visit again on " + esc(Q.formatDateDisplay(a.followUpDate)) + ".</p>" : "") +
            '<div class="rx-sign"><div>' + esc(a.doctor) + "</div></div>" +
            "</div>";
    }

    function print(a) {

        var frame = document.createElement("iframe");

        frame.setAttribute("aria-hidden", "true");
        frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";

        document.body.appendChild(frame);

        var doc = frame.contentDocument;

        doc.open();
        doc.write("<!DOCTYPE html><html><head><meta charset='utf-8'><title>Prescription</title><style>" +
            CSS + "@page{margin:14mm}</style></head><body>" + sheetHtml(a) + "</body></html>");
        doc.close();

        setTimeout(function () {
            frame.contentWindow.focus();
            frame.contentWindow.print();
            setTimeout(function () { frame.remove(); }, 1500);
        }, 150);
    }

    var overlay = null;
    var opener = null;

    function close() {

        if (!overlay) {
            return;
        }

        overlay.remove();
        overlay = null;
        document.removeEventListener("keydown", onKey, true);

        if (opener && opener.focus) {
            opener.focus();
        }
    }

    function onKey(e) {
        if (e.key === "Escape") {
            e.stopPropagation();
            close();
        }
    }

    function show(a) {

        close();

        opener = document.activeElement;

        overlay = document.createElement("div");
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", "Prescription");
        overlay.style.cssText = "position:fixed;inset:0;z-index:300;background:rgba(14,19,48,.55);display:flex;align-items:center;justify-content:center;padding:20px";

        overlay.innerHTML =
            "<style>" + CSS + "</style>" +
            '<div style="background:#fff;border-radius:14px;max-height:92vh;overflow:auto;width:min(760px,100%);box-shadow:0 20px 50px rgba(14,19,48,.3)">' +
                '<div style="display:flex;gap:8px;justify-content:flex-end;padding:12px 16px;border-bottom:1px solid #e7e8f5;position:sticky;top:0;background:#fff">' +
                    '<button type="button" data-rx="print" style="border:0;border-radius:8px;padding:8px 14px;background:#4759f5;color:#fff;font-weight:600;cursor:pointer">Print</button>' +
                    '<button type="button" data-rx="close" style="border:1px solid #d5d9ee;border-radius:8px;padding:8px 14px;background:#fff;font-weight:600;cursor:pointer">Close</button>' +
                "</div>" +
                sheetHtml(a) +
            "</div>";

        overlay.addEventListener("click", function (e) {

            var action = e.target.getAttribute && e.target.getAttribute("data-rx");

            if (action === "print") { print(a); }
            if (action === "close" || e.target === overlay) { close(); }
        });

        document.body.appendChild(overlay);
        document.addEventListener("keydown", onKey, true);

        overlay.querySelector('[data-rx="print"]').focus();
    }

    window.CureSyncRx = { show: show, print: print, close: close };

})(window);
