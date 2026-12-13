import { useEffect, useRef } from "react";

// Wraps a page's React markup and handles what each HTML file used to do itself:
//   1. role check  (was <body data-allow="..."> + auth.js)
//   2. load the page's scripts in order, after React has rendered the markup
// The page logic still lives in /public/legacy/*.js (unchanged), so every feature behaves as before.

function getUser() {
  try { return JSON.parse(sessionStorage.getItem("loggedInUser")); } catch { return null; }
}

function homeFor(role) {
  return role === "patient" ? "patient.html" : role === "doctor" ? "doctor.html" : "dashboard.html";
}

function loadScript(src) {
  return new Promise((resolve) => {
    const el = document.createElement("script");
    el.src = src;
    el.async = false;
    el.onload = () => resolve();
    el.onerror = () => { console.error("CureSync: could not load " + src); resolve(); };
    document.body.appendChild(el);
  });
}

export default function LegacyPage({ allow = "", scripts = [], children }) {
  const allowed = allow.split(",").map((r) => r.trim()).filter(Boolean);
  const user = getUser();
  const role = user && user.role ? String(user.role).toLowerCase() : "";
  const isPublic = allowed.length === 0;
  const canView = isPublic || (user && allowed.includes(role));
  const started = useRef(false);

  useEffect(() => {
    if (!canView) {
      window.location.replace(!user ? "index.html" : homeFor(role));
      return;
    }
    if (started.current) return;
    started.current = true;
    document.body.setAttribute("data-allow", allow);
    (async () => {
      for (const src of scripts) await loadScript(src);
    })();
  }, []); // eslint-disable-line

  return canView ? <>{children}</> : null;
}
