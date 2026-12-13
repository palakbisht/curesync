// Converted from billing.html. Markup is unchanged; page behaviour is in db.js, auth.js, billing.js.
import "../styles/style.css";
import "../styles/hms.css";
import "../styles/theme.css";
import LegacyPage from "../components/LegacyPage";

const SCRIPTS = [
  "/legacy/db.js",
  "/legacy/auth.js",
  "/legacy/billing.js",
];

export default function Billing() {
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
            {"Billing & Fees"}
          </h2>
          <p className="sub">
            Consultation fees, bed charges, bills, payments and receipts.
          </p>
          <div className="tabs" id="tabs">
            <button className="tab on" data-p="pNew">
              New bill
            </button>
            {" "}
            <button className="tab" data-p="pBills">
              Bills
            </button>
            {" "}
            <button className="tab" data-p="pFees">
              Fees
            </button>
            {" "}
            <button className="tab" data-p="pSum">
              Summary
            </button>
          </div>
          <div className="pane on" id="pNew">
            <div className="box">
              <h3>
                Patient
              </h3>
              <div className="row" style={{ marginTop: "0" }}>
                <input id="bPatient" list="patList" placeholder="Patient name" autoComplete="off" />
                <datalist id="patList"></datalist>
                <select id="bDoctor"></select>
                {" "}
                <button className="hbtn alt" id="bAuto">
                  Auto-add charges
                </button>
                {" "}
                <button className="hbtn alt" id="bConsult">
                  + Consultation fee
                </button>
              </div>
              <div id="bNotes"></div>
            </div>
            <div className="box">
              <h3>
                {"Items "}
                <em id="bCount"></em>
              </h3>
              <div className="scroll">
                <table className="t">
                  <thead>
                    <tr>
                      <th>
                        Description
                      </th>
                      <th style={{ width: "90px" }}>
                        Qty
                      </th>
                      <th style={{ width: "130px" }}>
                        Rate (₹)
                      </th>
                      <th style={{ width: "130px" }}>
                        Amount
                      </th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody id="bItems"></tbody>
                </table>
              </div>
              <div className="row">
                <input id="iDesc" placeholder="Charge description" style={{ minWidth: "210px" }} />
                {" "}
                <select id="iCategory" aria-label="Charge category" defaultValue="Medicine">
                  <option>Medicine</option><option>Laboratory</option><option>Procedure</option><option>Other</option>
                </select>
                {" "}
                <input id="iDate" type="date" aria-label="Charge date" />
                {" "}
                <input id="iPatientId" placeholder="Patient ID (optional)" aria-label="Patient ID" style={{ width: "160px" }} />
                {" "}
                <input id="iQty" type="number" min="1" defaultValue="1" style={{ width: "80px" }} />
                {" "}
                <input id="iRate" type="number" min="0" placeholder="Rate ₹" style={{ width: "120px" }} />
                {" "}
                <button className="hbtn alt" id="iAdd">
                  Add item
                </button>
              </div>
            </div>
            <div className="box">
              <h3>
                Total
              </h3>
              <p className="pinfo">
                {"Subtotal: "}
                <b id="tSub">
                  ₹0
                </b>
              </p>
              <div className="row" style={{ marginTop: "0" }}>
                <label>
                  {"Discount ₹ "}
                  <input id="bDisc" type="number" min="0" defaultValue="0" style={{ width: "110px" }} />
                </label>
                {" "}
                <span className="pinfo" style={{ margin: "0" }}>
                  {"Total: "}
                  <b id="tTotal">
                    ₹0
                  </b>
                </span>
              </div>
              <div className="row">
                <label>
                  {"Paid now ₹ "}
                  <input id="bPay" type="number" min="0" defaultValue="0" style={{ width: "120px" }} />
                </label>
                {" "}
                <select id="bMode"></select>
                {" "}
                <button className="hbtn" id="bCreate">
                  Create bill
                </button>
                {" "}
                <button className="hbtn alt" id="bReset">
                  Clear
                </button>
              </div>
            </div>
          </div>
          <div className="pane" id="pBills">
            <div className="box">
              <div className="row" style={{ marginTop: "0" }}>
                <span id="chips"></span>
                {" "}
                <input type="search" id="bSearch" placeholder="Search patient or bill no." />
              </div>
              <div className="scroll">
                <table className="t">
                  <thead>
                    <tr>
                      <th>
                        Bill
                      </th>
                      <th>
                        Patient
                      </th>
                      <th>
                        Date
                      </th>
                      <th>
                        Total
                      </th>
                      <th>
                        Paid
                      </th>
                      <th>
                        Due
                      </th>
                      <th>
                        Status
                      </th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody id="bBody"></tbody>
                </table>
              </div>
              <p className="sub" id="bHint" style={{ margin: "12px 0 0" }} hidden>
                Refunds and voiding a bill need an admin login. Bills are never deleted, so the record stays complete.
              </p>
            </div>
            <div className="box" id="payBox" hidden>
              <h3 id="payTitle">
                Record payment
              </h3>
              <div className="row" style={{ marginTop: "0" }}>
                <label>
                  {"Amount ₹ "}
                  <input id="payAmt" type="number" min="1" style={{ width: "130px" }} />
                </label>
                {" "}
                <select id="payMode"></select>
                {" "}
                <input id="payNote" placeholder="Reason for refund" hidden style={{ minWidth: "220px" }} />
                {" "}
                <button className="hbtn" id="payGo">
                  Record payment
                </button>
                {" "}
                <button className="hbtn alt" id="payCancel">
                  Cancel
                </button>
              </div>
            </div>
          </div>
          <div className="pane" id="pFees">
            <div className="box">
              <h3>
                Consultation fees
              </h3>
              <div className="row" style={{ marginTop: "0" }}>
                <label>
                  {"Default fee ₹ "}
                  <input id="fDefault" type="number" min="0" style={{ width: "120px" }} />
                </label>
                {" "}
                <span className="sub" style={{ margin: "0" }}>
                  Used for any doctor without their own fee.
                </span>
              </div>
              <div className="scroll" style={{ marginTop: "12px" }}>
                <table className="t">
                  <thead>
                    <tr>
                      <th>
                        Doctor
                      </th>
                      <th style={{ width: "180px" }}>
                        Fee ₹
                      </th>
                    </tr>
                  </thead>
                  <tbody id="fBody"></tbody>
                </table>
              </div>
              <div className="row">
                <button className="hbtn" id="fSave">
                  Save fees
                </button>
              </div>
            </div>
            <div className="box">
              <h3>
                {"Bed charges per day "}
                <em>
                  <a href="beds.html">
                    {"change on Beds & Wards"}
                  </a>
                </em>
              </h3>
              <div className="scroll">
                <table className="t">
                  <thead>
                    <tr>
                      <th>
                        Ward
                      </th>
                      <th>
                        Type
                      </th>
                      <th>
                        Charge per day
                      </th>
                    </tr>
                  </thead>
                  <tbody id="wBody"></tbody>
                </table>
              </div>
            </div>
          </div>
          <div className="pane" id="pSum">
            <div className="stats" id="sStats"></div>
            <div className="box">
              <h3>
                Collections, last 7 days
              </h3>
              <div className="scroll">
                <table className="t">
                  <thead>
                    <tr>
                      <th>
                        Date
                      </th>
                      <th>
                        Payments
                      </th>
                      <th>
                        Collected
                      </th>
                    </tr>
                  </thead>
                  <tbody id="sDays"></tbody>
                </table>
              </div>
            </div>
            <div className="box">
              <h3>
                Outstanding dues
              </h3>
              <div className="scroll">
                <table className="t">
                  <thead>
                    <tr>
                      <th>
                        Bill
                      </th>
                      <th>
                        Patient
                      </th>
                      <th>
                        Billed on
                      </th>
                      <th>
                        Due
                      </th>
                    </tr>
                  </thead>
                  <tbody id="sDue"></tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LegacyPage>
  );
}
