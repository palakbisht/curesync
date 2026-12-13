// Converted from staff.html. Markup is unchanged; page behaviour is in db.js, auth.js, staff.js.
import "../styles/style.css";
import "../styles/hms.css";
import "../styles/theme.css";
import LegacyPage from "../components/LegacyPage";

const SCRIPTS = [
  "/legacy/db.js",
  "/legacy/auth.js",
  "/legacy/staff.js",
];

export default function Staff() {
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
            Staff Management
          </h2>
          <p className="sub">
            {"Staff, duty roster, attendance & leave, and monthly payroll."}
          </p>
          <div className="tabs" id="tabs">
            <button className="tab on" data-p="pStaff">
              Staff
            </button>
            {" "}
            <button className="tab" data-p="pRoster">
              Duty Roster
            </button>
            {" "}
            <button className="tab" data-p="pAtt">
              Attendance
            </button>
            {" "}
            <button className="tab" data-p="pPay">
              Payroll
            </button>
          </div>
          <div className="pane on" id="pStaff">
            <div className="box">
              <h3 id="sFormTitle">
                Add staff member
              </h3>
              <div className="row">
                <input id="sName" placeholder="Name" />
                {" "}
                <select id="sRole">
                  <option>
                    Doctor
                  </option>
                  <option>
                    Nurse
                  </option>
                  <option>
                    Lab Tech
                  </option>
                  <option>
                    Pharmacist
                  </option>
                  <option>
                    Receptionist
                  </option>
                </select>
                {" "}
                <input id="sDept" placeholder="Department" />
                {" "}
                <input id="sSal" type="number" min="1" placeholder="Monthly salary" />
                {" "}
                <input id="sPhone" placeholder="Phone" />
                {" "}
                <label>
                  {"Joined "}
                  <input type="date" id="sJoin" />
                </label>
                {" "}
                <button className="hbtn" id="sAdd">
                  Add
                </button>
                {" "}
                <button className="hbtn alt" id="sCancel" hidden>
                  Cancel
                </button>
              </div>
            </div>
            <div className="box scroll">
              <table className="t">
                <thead>
                  <tr>
                    <th>
                      Name
                    </th>
                    <th>
                      Role
                    </th>
                    <th>
                      Department
                    </th>
                    <th>
                      Phone
                    </th>
                    <th>
                      Joined
                    </th>
                    <th>
                      Salary
                    </th>
                    <th>
                      Status
                    </th>
                    <th></th>
                  </tr>
                </thead>
                <tbody id="sBody"></tbody>
              </table>
            </div>
          </div>
          <div className="pane" id="pRoster">
            <div className="box">
              <div className="row" style={{ margin: "0 0 12px" }}>
                <label>
                  {"Week starting "}
                  <input type="date" id="rDate" />
                </label>
                <button className="hbtn alt" id="rCopy">
                  Copy previous week
                </button>
                <button className="hbtn red" id="rClear">
                  Clear week
                </button>
                <span className="sub" style={{ margin: "0" }}>
                  Rules: night shift cannot be followed by a morning shift; max 6 shifts a week.
                </span>
              </div>
              <div className="scroll">
                <table className="t" id="rTable"></table>
              </div>
            </div>
            <div className="box">
              <h3>
                {"Shift coverage "}
                <em>
                  red = no nurse on the shift, amber = no doctor
                </em>
              </h3>
              <div className="scroll">
                <table className="t covt" id="rCover"></table>
              </div>
            </div>
          </div>
          <div className="pane" id="pAtt">
            <div className="box">
              <div className="row" style={{ margin: "0 0 12px" }}>
                <label>
                  {"Date "}
                  <input type="date" id="aDate" />
                </label>
              </div>
              <div className="scroll">
                <table className="t">
                  <thead>
                    <tr>
                      <th>
                        Staff
                      </th>
                      <th>
                        Shift
                      </th>
                      <th>
                        Check-in
                      </th>
                      <th>
                        Check-out
                      </th>
                      <th>
                        Worked
                      </th>
                      <th>
                        Overtime
                      </th>
                      <th>
                        Status
                      </th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody id="aBody"></tbody>
                </table>
              </div>
            </div>
          </div>
          <div className="pane" id="pPay">
            <div className="box">
              <div className="row" style={{ margin: "0 0 12px" }}>
                <label>
                  {"Month "}
                  <input type="month" id="pMonth" />
                </label>
                <button className="hbtn alt" onClick={(event) => { window.print(); }}>
                  Print
                </button>
                <button className="hbtn alt" id="pCsv">
                  Export CSV
                </button>
                <button className="hbtn" id="pFin">
                  Finalise month
                </button>
                <button className="hbtn red" id="pReopen" hidden>
                  Reopen month
                </button>
                <span id="pState"></span>
              </div>
              <p className="sub">
                Rule: 26 working days; late beyond 10 min = late mark; 3 late marks = half-day deduction; overtime paid at 1.5× hourly rate; paid leave is not deducted. Finalising a month locks its figures so later salary changes do not rewrite it.
              </p>
              <div className="scroll">
                <table className="t">
                  <thead>
                    <tr>
                      <th>
                        Staff
                      </th>
                      <th>
                        Present
                      </th>
                      <th>
                        Paid leave
                      </th>
                      <th>
                        Half days
                      </th>
                      <th>
                        Absent
                      </th>
                      <th>
                        Late marks
                      </th>
                      <th>
                        OT hrs
                      </th>
                      <th>
                        Net salary
                      </th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody id="pBody"></tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LegacyPage>
  );
}
