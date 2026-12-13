// Converted from doctor.html. Markup is unchanged; page behaviour is in db.js, auth.js, user.js, queue.js, rx.js, doctor.js.
import "../styles/doctor.css";
import "../styles/theme.css";
import LegacyPage from "../components/LegacyPage";

const SCRIPTS = [
  "/legacy/db.js",
  "/legacy/auth.js",
  "/legacy/user.js",
  "/legacy/queue.js",
  "/legacy/rx.js",
  "/legacy/doctor.js",
];

export default function Doctor() {
  return (
    <LegacyPage allow="doctor,admin,receptionist" scripts={SCRIPTS}>
      <div className="sidepanel">
        <h1 className="logo">
          ✚ CureSync
        </h1>
        <a href="dashboard.html" className="nav-items">
          <i className="fa-solid fa-house"></i>
          {" "}
          <span>
            Home
          </span>
        </a>
        {" "}
        <a href="patient.html" className="nav-items">
          <i className="fa-solid fa-users"></i>
          {" "}
          <span>
            Patient
          </span>
        </a>
        {" "}
        <a href="doctor.html" className="nav-items active">
          <i className="fa-solid fa-stethoscope"></i>
          {" "}
          <span>
            Doctor
          </span>
        </a>
        <a href="billing.html" className="nav-items">
          <i className="fa-solid fa-file-invoice-dollar"></i>
          {" "}
          <span>
            Billing
          </span>
        </a>
        <a href="#" className="nav-items" id="navAvailability">
          <i className="fa-solid fa-clock"></i>
          {" "}
          <span>
            Availability
          </span>
        </a>
      </div>
      <div className="panel">
        <div className="greeting">
          <h3>
            Hello!
          </h3>
          <label className="doctor-picker" id="doctorPickerWrap" hidden>
            <span>
              Viewing
            </span>
            {" "}
            <select id="doctorPicker" aria-label="Choose doctor"></select>
          </label>
          <div className="notif-wrap">
            <button type="button" className="bell-btn" id="bellBtn" aria-label="Notifications" aria-expanded="false" aria-controls="notifPanel">
              <i className="fa-solid fa-bell"></i>
              {" "}
              <span className="bell-count" id="bellCount" hidden></span>
            </button>
            <div className="notif-panel" id="notifPanel" role="region" aria-label="Notifications" hidden></div>
          </div>
          <div className="profile">
            <img src="/admin.webp" id="Admin" width="50" height="50" alt="" />
            <div id="admin">
              <strong>
                —
              </strong>
              {" "}
              <small></small>
            </div>
            <i className="fa-solid fa-chevron-down"></i>
          </div>
        </div>
      </div>
      <div className="quick-action">
        <a href="#appointmentsSection" className="action-card" data-filter="all">
          <i className="fa-regular fa-calendar-check"></i>
          <h2 id="doctorTotalAppointments">
            0
          </h2>
          <div>
            <strong>
              Total Appointments
            </strong>
            {" "}
            <small className="stat-date">
              Today
            </small>
          </div>
          <span>
            →
          </span>
        </a>
        {" "}
        <a href="#appointmentsSection" className="action-card" data-filter="seen">
          <i className="fa-solid fa-user-group"></i>
          <h2 id="doctorPatientsSeen">
            0
          </h2>
          <div>
            <strong>
              Patients Seen
            </strong>
            {" "}
            <small className="stat-date">
              Today
            </small>
          </div>
          <span>
            →
          </span>
        </a>
        {" "}
        <a href="#appointmentsSection" className="action-card" data-filter="consult">
          <i className="fa-solid fa-stethoscope"></i>
          <h2 id="doctorPatientsAvailable">
            0
          </h2>
          <div>
            <strong>
              Patients Available
            </strong>
            {" "}
            <small className="stat-date">
              Today
            </small>
          </div>
          <span>
            →
          </span>
        </a>
        {" "}
        <a href="#appointmentsSection" className="action-card" data-filter="completed">
          <i className="fa-regular fa-circle-check"></i>
          <h2 id="doctorCompleted">
            0
          </h2>
          <div>
            <strong>
              Completed
            </strong>
            {" "}
            <small className="stat-date">
              Today
            </small>
          </div>
          <span>
            →
          </span>
        </a>
      </div>
      <div className="dashboard-lower">
        <div className="current-appointment" id="currentAppointmentBox">
          <h4>
            Current Appointment
          </h4>
        </div>
        <div className="appointments-section" id="appointmentsSection">
          <div className="section-heading">
            <h3 id="appointmentsHeading">
              Appointments
            </h3>
            <label className="date-selector">
              <i className="fa-regular fa-calendar"></i>
              {" "}
              <input type="date" id="appointmentDateFilter" aria-label="Show appointments for date" />
            </label>
          </div>
          <div className="table-tools">
            <input type="search" id="apptSearch" placeholder="Search name, token or reason" aria-label="Search appointments" />
            {" "}
            <select id="apptSort" aria-label="Sort appointments">
              <option value="queue">
                Queue order
              </option>
              <option value="name">
                Patient name A–Z
              </option>
              <option value="token">
                Token
              </option>
              <option value="status">
                Status
              </option>
              <option value="recent">
                Recently booked
              </option>
            </select>
          </div>
          <div className="appointments-table">
            <div className="table-header">
              <span>
                Token
              </span>
              {" "}
              <span>
                Time
              </span>
              {" "}
              <span>
                Patient Name
              </span>
              {" "}
              <span>
                Reason
              </span>
              {" "}
              <span>
                Status
              </span>
              {" "}
              <span>
                Action
              </span>
            </div>
            <div id="doctorAppointmentList"></div>
            <div className="full-schedule">
              <button type="button" id="fullScheduleBtn">
                View Full Schedule
              </button>
            </div>
          </div>
        </div>
        <div className="doctor-info">
          <h3>
            Doctor Information
          </h3>
          <p className="doctor-sub" id="doctorInfoSub"></p>
          <div className="doctor-tabs" role="tablist">
            <button type="button" className="tab active" role="tab" data-tab="qualifications" aria-selected="true">
              Qualifications
            </button>
            {" "}
            <button type="button" className="tab" role="tab" data-tab="experience" aria-selected="false">
              Experience
            </button>
          </div>
          <div className="qualification-list" id="doctorInfoList"></div>
          <div className="certifications" id="doctorCertifications"></div>
          <div className="doctor-profile-editor" id="doctorProfileEditor" hidden></div>
        </div>
      </div>
      <section className="insights" aria-label="Consultation insights">
        <h3>
          Insights
        </h3>
        <div className="insight-tiles">
          <div className="tile">
            <small>
              Average consultation time
            </small>
            {" "}
            <strong id="insAvg">
              —
            </strong>
            {" "}
            <span id="insAvgSub"></span>
          </div>
          <div className="tile">
            <small id="insDayLabel">
              Patients seen
            </small>
            {" "}
            <strong id="insDay">
              0
            </strong>
            {" "}
            <span>
              on the selected date
            </span>
          </div>
          <div className="tile">
            <small>
              Patients seen
            </small>
            {" "}
            <strong id="insWeek">
              0
            </strong>
            {" "}
            <span>
              in the 7 days up to the selected date
            </span>
          </div>
          <div className="tile">
            <small>
              Cancellations
            </small>
            {" "}
            <strong id="insCancel">
              0
            </strong>
            {" "}
            <span>
              in the same 7 days
            </span>
          </div>
        </div>
        <div className="chart-head">
          <strong>
            Patients per day
          </strong>
          {" "}
          <span className="legend">
            <i className="lg booked"></i>
            {"Booked "}
            <i className="lg seen"></i>
            Seen
          </span>
        </div>
        <div className="week-chart" id="weekChart" role="img" aria-label="Bar chart of patients per day for the last 7 days"></div>
      </section>
      <div className="drawer-overlay" id="drawerOverlay" hidden></div>
      <aside className="drawer" id="detailDrawer" role="dialog" aria-modal="true" aria-labelledby="drawerTitle" aria-hidden="true">
        <div className="drawer-head">
          <h3 id="drawerTitle">
            Appointment Details
          </h3>
          <button type="button" className="drawer-close" id="drawerClose" aria-label="Close details">
            ×
          </button>
        </div>
        <div className="drawer-body" id="drawerBody"></div>
      </aside>
      <div className="modal" id="consultModal" hidden>
        <div className="modal-box" role="dialog" aria-modal="true" aria-labelledby="consultTitle">
          <div className="modal-head">
            <div>
              <h3 id="consultTitle">
                Complete Consultation
              </h3>
              <small id="consultPatient"></small>
            </div>
            <button type="button" className="drawer-close" data-close="consultModal" aria-label="Close">
              ×
            </button>
          </div>
          <form id="consultForm" noValidate>
            <label className="field">
              <span>
                {"Diagnosis "}
                <em>
                  (required)
                </em>
              </span>
              {" "}
              <input type="text" id="cDiagnosis" maxLength="120" placeholder="e.g. Seasonal allergic rhinitis" />
            </label>
            {" "}
            <label className="field">
              <span>
                {"Consultation notes "}
                <em>
                  (private — only doctors see these)
                </em>
              </span>
              {" "}
              <textarea id="cNotes" rows="3" maxLength="1000" placeholder="Symptoms, examination findings, observations" />
            </label>
            <div className="field">
              <span>
                Prescription
              </span>
              <div id="rxRows"></div>
              <button type="button" className="link-add" id="addRxRow">
                + Add medicine
              </button>
            </div>
            <label className="field">
              <span>
                {"Advice for the patient "}
                <em>
                  (printed on the prescription)
                </em>
              </span>
              {" "}
              <textarea id="cAdvice" rows="2" maxLength="500" placeholder="Rest, fluids, diet, warning signs" />
            </label>
            {" "}
            <label className="field">
              <span>
                {"Follow-up date "}
                <em>
                  (optional)
                </em>
              </span>
              {" "}
              <input type="date" id="cFollowUp" />
            </label>
            <p className="form-error" id="cError" role="alert"></p>
            <div className="modal-actions">
              <button type="button" className="btn-ghost" data-close="consultModal">
                Cancel
              </button>
              {" "}
              <button type="submit" className="btn-primary" id="consultSave">
                {"Save & complete"}
              </button>
              {" "}
              <button type="button" className="btn-primary alt" id="consultSavePrint">
                {"Save, complete & print"}
              </button>
            </div>
          </form>
        </div>
      </div>
      <div className="modal" id="availModal" hidden>
        <div className="modal-box" role="dialog" aria-modal="true" aria-labelledby="availTitle">
          <div className="modal-head">
            <div>
              <h3 id="availTitle">
                Availability
              </h3>
              <small id="availStatus"></small>
            </div>
            <button type="button" className="drawer-close" data-close="availModal" aria-label="Close">
              ×
            </button>
          </div>
          <form id="availForm" noValidate>
            <div className="avail-grid" id="availRows"></div>
            <div className="field">
              <span>
                {"Days off "}
                <em>
                  (holidays, leave)
                </em>
              </span>
              <div className="off-add">
                <input type="date" id="availOffDate" aria-label="Add a day off" />
                {" "}
                <button type="button" className="btn-ghost" id="availAddOff">
                  Add
                </button>
              </div>
              <div className="chips" id="availOffList"></div>
            </div>
            <p className="form-note">
              Patients can only book inside these hours. Bookings that already exist are not changed.
            </p>
            <p className="form-error" id="availError" role="alert"></p>
            <div className="modal-actions">
              <button type="button" className="btn-ghost" id="availClear">
                Remove restrictions
              </button>
              {" "}
              <button type="button" className="btn-ghost" data-close="availModal">
                Cancel
              </button>
              {" "}
              <button type="submit" className="btn-primary">
                Save availability
              </button>
            </div>
          </form>
        </div>
      </div>
    </LegacyPage>
  );
}
