// Converted from beds.html. Markup is unchanged; page behaviour is in db.js, auth.js, beds.js.
import "../styles/style.css";
import "../styles/hms.css";
import "../styles/theme.css";
import LegacyPage from "../components/LegacyPage";

const SCRIPTS = [
  "/legacy/db.js",
  "/legacy/auth.js",
  "/legacy/beds.js",
];

export default function Beds() {
  return (
    <LegacyPage allow="admin,receptionist" scripts={SCRIPTS}>
      <div className="layout">
        <div className="sidepanel">
          <h1 className="logo">
            ✚ CureSync
          </h1>
          <a href="dashboard.html" className="nav-items">
            <i className="fa-solid fa-house"></i>
            <span>
              Dashboard
            </span>
          </a>
          {" "}
          <a href="patient.html" className="nav-items">
            <i className="fa-solid fa-users"></i>
            <span>
              Patient
            </span>
          </a>
          {" "}
          <a href="doctor.html" className="nav-items">
            <i className="fa-solid fa-stethoscope"></i>
            <span>
              Doctor
            </span>
          </a>
          {" "}
          <a href="beds.html" className="nav-items">
            <i className="fa-solid fa-bed"></i>
            <span>
              {"Beds & Wards"}
            </span>
          </a>
          {" "}
          <a href="staff.html" className="nav-items">
            <i className="fa-solid fa-user-nurse"></i>
            <span>
              Staff
            </span>
          </a>
          {" "}
          <a href="billing.html" className="nav-items">
            <i className="fa-solid fa-file-invoice-dollar"></i>
            <span>
              {"Billing & Fees"}
            </span>
          </a>
        </div>
        <div className="page hms">
          <h2>
            {"Bed & Ward Management"}
          </h2>
          <p className="sub">
            Live availability. Select a bed to admit, reserve, discharge, transfer or update it. Open this page in two tabs and changes sync instantly.
          </p>
          <div id="alerts" aria-live="polite"></div>
          <div className="stats" id="stats"></div>
          <div className="box legend">
            <span>
              <i className="fa-solid fa-bed lg-available"></i>
              {" Available"}
            </span>
            {" "}
            <span>
              <i className="fa-solid fa-user-injured lg-occupied"></i>
              {" Occupied"}
            </span>
            {" "}
            <span>
              <i className="fa-solid fa-bookmark lg-reserved"></i>
              {" Reserved"}
            </span>
            {" "}
            <span>
              <i className="fa-solid fa-broom lg-cleaning"></i>
              {" Cleaning"}
            </span>
            {" "}
            <span>
              <i className="fa-solid fa-wrench lg-maintenance"></i>
              {" Maintenance"}
            </span>
          </div>
          <div className="box toolbar">
            <div className="row" style={{ marginTop: "0" }}>
              <input id="q" type="search" placeholder="Search bed, patient or doctor" aria-label="Search beds" />
              {" "}
              <select id="fward" aria-label="Filter by ward"></select>
              {" "}
              <button className="hbtn alt" data-a="showaddward" type="button">
                <i className="fa-solid fa-plus"></i>
                {" Add ward"}
              </button>
            </div>
            <div className="row" id="chips"></div>
          </div>
          <div className="box" id="wardForm" hidden>
            <h3>
              <span>
                New ward
              </span>
            </h3>
            <div className="row">
              <input id="wname" placeholder="Ward name" maxLength="30" aria-label="Ward name" />
              {" "}
              <input id="wtype" placeholder="Type (e.g. Surgical)" maxLength="30" aria-label="Ward type" />
              {" "}
              <input id="wfloor" placeholder="Floor" maxLength="10" size="8" aria-label="Floor" />
              {" "}
              <input id="wcount" type="number" min="0" max="50" defaultValue="4" aria-label="Number of beds" title="Number of beds" />
              {" "}
              <input id="wrate" type="number" min="0" placeholder="₹ per day" aria-label="Charge per day" />
              {" "}
              <button className="hbtn" data-a="addward" type="button">
                Create ward
              </button>
              {" "}
              <button className="hbtn alt" data-a="hideaddward" type="button">
                Cancel
              </button>
            </div>
          </div>
          <div id="wards"></div>
          <div className="box" id="panel" aria-live="polite">
            <h3>
              Selected bed
            </h3>
            <p className="sub" id="panelMsg">
              Select a bed above to see its details and actions.
            </p>
            <div id="panelBody"></div>
          </div>
          <div className="box">
            <h3>
              <span>
                Admission history
              </span>
              <em>
                <button className="hbtn alt sm" data-a="export" type="button">
                  <i className="fa-solid fa-file-csv"></i>
                  {" Export CSV"}
                </button>
              </em>
            </h3>
            <div className="row" style={{ margin: "0 0 12px" }}>
              <input id="hq" type="search" placeholder="Filter by patient, ward, bed or doctor" aria-label="Filter history" />
            </div>
            <div className="scroll">
              <table className="t">
                <thead>
                  <tr>
                    <th>
                      Patient
                    </th>
                    <th>
                      Ward / Bed
                    </th>
                    <th>
                      Doctor
                    </th>
                    <th>
                      Reason
                    </th>
                    <th>
                      Admitted
                    </th>
                    <th>
                      Discharged
                    </th>
                    <th>
                      Stay
                    </th>
                    <th>
                      Outcome
                    </th>
                    <th>
                      By
                    </th>
                  </tr>
                </thead>
                <tbody id="hist"></tbody>
              </table>
            </div>
            <div className="row">
              <button className="hbtn alt sm" data-a="more" type="button" id="moreBtn" hidden>
                Show more
              </button>
            </div>
          </div>
          <div className="box">
            <h3>
              <span>
                Transfer log
              </span>
            </h3>
            <div className="scroll">
              <table className="t">
                <thead>
                  <tr>
                    <th>
                      Time
                    </th>
                    <th>
                      Patient
                    </th>
                    <th>
                      From
                    </th>
                    <th>
                      To
                    </th>
                    <th>
                      Reason
                    </th>
                    <th>
                      By
                    </th>
                  </tr>
                </thead>
                <tbody id="tlog"></tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </LegacyPage>
  );
}
