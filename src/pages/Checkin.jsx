// Converted from checkin.html. Markup is unchanged; page behaviour is in db.js, auth.js, queue.js, checkin.js.
import "../styles/style.css";
import "../styles/hms.css";
import "../styles/theme.css";
import LegacyPage from "../components/LegacyPage";

const SCRIPTS = [
  "/legacy/db.js",
  "https://cdnjs.cloudflare.com/ajax/libs/html5-qrcode/2.3.8/html5-qrcode.min.js",
  "/legacy/auth.js",
  "/legacy/queue.js",
  "/legacy/checkin.js",
];

export default function Checkin() {
  return (
    <LegacyPage allow="admin,receptionist" scripts={SCRIPTS}>
      <div className="layout">
        <div className="sidepanel">
          <h1 className="logo">
            ✚ CureSync
          </h1>
          <a href="dashboard.html" className="nav-items">
            <span>
              🏠 Dashboard
            </span>
          </a>
          <a href="beds.html" className="nav-items">
            <span>
              {"🛏 Beds & Wards"}
            </span>
          </a>
          {" "}
          <a href="staff.html" className="nav-items">
            <span>
              👩‍⚕️ Staff
            </span>
          </a>
          <a href="checkin.html" className="nav-items">
            <span>
              📷 QR Check-in
            </span>
          </a>
        </div>
        <div className="page hms">
          <h2>
            Patient Check-in
          </h2>
          <p className="sub">
            Scan the patient's appointment QR, or type the token or appointment code.
          </p>
          <div className="box">
            <div id="reader" style={{ maxWidth: "360px" }}></div>
            <div className="row">
              <button className="hbtn" id="cam">
                Start camera
              </button>
              <input id="manual" placeholder="Token e.g. A-028" />
              <button className="hbtn alt" id="go">
                Check in
              </button>
            </div>
          </div>
          <div id="out"></div>
        </div>
      </div>
    </LegacyPage>
  );
}
