// Converted from dashboard.html. Markup is unchanged; page behaviour is in db.js, auth.js, queue.js, app.js, user.js, bedstats.js, dashboard-inline.js.
import "../styles/style.css";
import "../styles/theme.css";
import LegacyPage from "../components/LegacyPage";

const SCRIPTS = [
  "/legacy/db.js",
  "/legacy/auth.js",
  "/legacy/queue.js",
  "/legacy/app.js",
  "/legacy/user.js",
  "/legacy/bedstats.js",
  "/legacy/dashboard-inline.js",
  "/legacy/dashboard-metrics.js",
];

export default function Dashboard() {
  return (
    <LegacyPage allow="admin,receptionist" scripts={SCRIPTS}>
      <div className="layout">
        <div className="sidepanel">
          <h1 className="logo">
            ✚ CureSync
          </h1>
          <a href="dashboard.html" className="nav-items active">
            <i className="fa-solid fa-house"></i>
            {" "}
            <span>
              Dashboard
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
          <a href="doctor.html" className="nav-items">
            <i className="fa-solid fa-stethoscope"></i>
            {" "}
            <span>
              Doctor
            </span>
          </a>
          {" "}
          <a href="beds.html" className="nav-items">
            <i className="fa-solid fa-bed"></i>
            {" "}
            <span>
              {"Beds & Wards"}
            </span>
          </a>
          {" "}
          <a href="staff.html" className="nav-items">
            <i className="fa-solid fa-user-nurse"></i>
            {" "}
            <span>
              Staff
            </span>
          </a>
          {" "}
          <a href="billing.html" className="nav-items">
            <i className="fa-solid fa-file-invoice-dollar"></i>
            {" "}
            <span>
              {"Billing & Fees"}
            </span>
          </a>
          {" "}
          <a href="checkin.html" className="nav-items">
            <i className="fa-solid fa-qrcode"></i>
            {" "}
            <span>
              QR Check-in
            </span>
          </a>
        </div>
        <div className="page">
          <div className="header">
            <div className="panel">
              <div className="search-wrap">
                <i className="fa-solid fa-magnifying-glass"></i>
                {" "}
                <input placeholder="Search patients, appointments..." className="search" />
              </div>
              <div className="notif-wrap">
                <i className="fa-solid fa-bell notification" id="notification"></i>
                {" "}
                <span className="notif-badge">
                  3
                </span>
              </div>
              <div className="notif-wrap">
                <i className="fa-regular fa-envelope notification" id="Message"></i>
                {" "}
                <span className="notif-badge notif-badge-blue">
                  5
                </span>
              </div>
              <div className="profile">
                <img src="/admin.webp" id="Admin" width="50" height="50" />
                <div id="admin">
                  <strong>
                    Admin
                  </strong>
                  {" "}
                  <small>
                    Super Admin
                  </small>
                </div>
                <i className="fa-solid fa-chevron-down"></i>
              </div>
            </div>
          </div>
          <div className="dashboard-heading">
            <div>
              <strong>
                Dashboard
              </strong>
              {" "}
              <small id="Adminname">
                Welcome back, Admin! 👋
              </small>
            </div>
            <div className="calendar">
              <i className="fa-regular fa-calendar"></i>
              <div>
                <small id="currentDate">
                  10 Aug 2026
                </small>
              </div>
              <i className="fa-solid fa-chevron-down"></i>
              <div id="calendarPopup"></div>
            </div>
          </div>
          <div className="Data" id="dashStats">
            <div className="box">
              <i className="fa-solid fa-calendar-days"></i>
              <div>
                <span>
                  Total Appointments
                </span>
                {" "}
                <strong id="totalAppointments">
                  —
                </strong>
                {" "}
                <small className="trend">Loading database records</small>
              </div>
              <svg className="sparkline" viewBox="0 0 80 34" preserveAspectRatio="none">
                <polyline points="0,26 12,22 24,25 36,14 48,18 60,8 72,10 80,4"></polyline>
              </svg>
            </div>
            <div className="box">
              <i className="fa-solid fa-users"></i>
              <div>
                <span>
                  Total Patients
                </span>
                {" "}
                <strong id="totalPatients">
                  —
                </strong>
                {" "}
                <small className="trend">Loading database records</small>
              </div>
              <svg className="sparkline" viewBox="0 0 80 34" preserveAspectRatio="none">
                <polyline points="0,12 12,20 24,10 36,22 48,16 60,24 72,14 80,18"></polyline>
              </svg>
            </div>
            <div className="box">
              <i className="fa-solid fa-stethoscope"></i>
              <div>
                <span>
                  Total Doctors
                </span>
                {" "}
                <strong id="totaldoctors">
                  —
                </strong>
                {" "}
                <small className="trend">Loading database records</small>
              </div>
              <svg className="sparkline" viewBox="0 0 80 34" preserveAspectRatio="none">
                <polyline points="0,20 12,24 24,18 36,20 48,12 60,16 72,6 80,10"></polyline>
              </svg>
            </div>
            <div className="box">
              <i className="fa-solid fa-clipboard-list"></i>
              <div>
                <span>
                  Total Consultations
                </span>
                {" "}
                <strong id="totalConsultations">
                  —
                </strong>
                {" "}
                <small className="trend up">
                  <i className="fa-solid fa-arrow-up"></i>
                  {" 15% from yesterday "}
                </small>
              </div>
              <svg className="sparkline" viewBox="0 0 80 34" preserveAspectRatio="none">
                <polyline points="0,24 12,18 24,22 36,10 48,14 60,6 72,12 80,4"></polyline>
              </svg>
            </div>
          </div>
          <div className="bedstrip" id="bedStrip" aria-live="polite"></div>
          <div className="Block">
            <div className="ROW1">
              <div className="Todayappointment" id="todayAppointments">
                <div className="box-title">
                  <div>
                    <h3>
                      <i className="fa-solid fa-calendar-check"></i>
                      {" Today's Appointments "}
                    </h3>
                    <small>
                      Upcoming schedule
                    </small>
                  </div>
                  <a className="view-all-btn" href="doctor.html">
                    View All
                  </a>
                </div>
                <div id="appointmentList"></div>
                <button className="view-btn" id="bookAppointment">
                  {" Book Appointment "}
                  <i className="fa-solid fa-plus"></i>
                </button>
                <button className="view-btn" id="viewSchedule">
                  {" View Schedule "}
                  <i className="fa-solid fa-arrow-right"></i>
                </button>
              </div>
              <div className="PatientNum">
                <div className="box-title">
                  <div>
                    <h3>
                      <i className="fa-solid fa-ticket"></i>
                      {" Patient Queue / Current Token "}
                    </h3>
                    <small>
                      Live queue status
                    </small>
                  </div>
                  <a className="view-all-btn" href="display.html">
                    View All
                  </a>
                </div>
                <div className="token-section">
                  <div className="current-token">
                    <small>
                      Current Token
                    </small>
                    {" "}
                    <strong id="currentToken">
                      A-024
                    </strong>
                  </div>
                  <div className="next-token">
                    <small>
                      Next Token
                    </small>
                    {" "}
                    <strong id="nextToken">
                      A-025
                    </strong>
                  </div>
                </div>
                <div className="queue-status">
                  <i className="fa-solid fa-circle-check"></i>
                  {" "}
                  <span>
                    Queue is running normally
                  </span>
                </div>
                <div className="queue-illustration">
                  <svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid meet">
                    <rect x="252" y="14" width="56" height="96" rx="8" className="q-door-frame"></rect>
                    <rect x="258" y="20" width="44" height="84" rx="4" className="q-door"></rect>
                    <circle cx="296" cy="64" r="2.5" className="q-handle"></circle>
                    <rect x="0" y="88" width="248" height="6" rx="3" className="q-bench"></rect>
                    <g className="q-person q-person-1">
                      <circle cx="26" cy="52" r="11"></circle>
                      <rect x="12" y="64" width="28" height="26" rx="8"></rect>
                    </g>
                    <g className="q-person q-person-2">
                      <circle cx="76" cy="48" r="11"></circle>
                      <rect x="62" y="60" width="28" height="30" rx="8"></rect>
                    </g>
                    <g className="q-person q-person-3">
                      <circle cx="126" cy="50" r="11"></circle>
                      <rect x="112" y="62" width="28" height="28" rx="8"></rect>
                    </g>
                    <g className="q-person q-person-4">
                      <circle cx="176" cy="48" r="11"></circle>
                      <rect x="162" y="60" width="28" height="30" rx="8"></rect>
                    </g>
                    <g className="q-person q-person-5">
                      <circle cx="222" cy="52" r="11"></circle>
                      <rect x="208" y="64" width="28" height="26" rx="8"></rect>
                    </g>
                  </svg>
                </div>
                <button className="view-btn">
                  {" Manage Queue "}
                  <i className="fa-solid fa-arrow-right"></i>
                </button>
              </div>
            </div>
            <div className="Row2">
              <div className="doctor">
                <div className="box-title">
                  <div>
                    <h3>
                      <i className="fa-solid fa-user-doctor"></i>
                      {" Doctor Availability "}
                    </h3>
                    <small>
                      Doctors available today
                    </small>
                  </div>
                  <a className="view-all-btn" href="doctor.html">
                    View All
                  </a>
                </div>
                <div id="doctorList"></div>
                <button className="view-btn" id="doctorDirectory">
                  {" Doctor Directory "}
                  <i className="fa-solid fa-arrow-right"></i>
                </button>
              </div>

            </div>
          </div>
        </div>
      </div>
      <div className="appointment-overlay" id="appointmentModal">
        <div className="appointment-box">
          <button className="close-btn" id="closeAppointment">
            ×
          </button>
          <div className="login-header">
            <div className="login-icon">
              <i className="fa-solid fa-calendar-plus"></i>
            </div>
            <h2>
              Book Appointment
            </h2>
            <p>
              Enter patient and appointment details
            </p>
          </div>
          <form id="appointmentForm">
            <div className="input-group">
              <label htmlFor="patientName">
                Patient Name
              </label>
              {" "}
              <input type="text" id="patientName" placeholder="Enter patient name" required />
            </div>
            <div className="input-group">
              <label htmlFor="patientAge">
                Age
              </label>
              {" "}
              <input type="number" id="patientAge" placeholder="Enter patient age" min="1" max="120" required />
            </div>
            <div className="input-group">
              <label htmlFor="appointmentDate">
                Appointment Date
              </label>
              {" "}
              <input type="date" id="appointmentDate" required />
            </div>
            <div className="input-group">
              <label htmlFor="appointmentTime">
                Appointment Time
              </label>
              {" "}
              <input type="time" id="appointmentTime" required />
            </div>
            <div className="input-group">
              <label htmlFor="appointmentDoctor">
                Doctor
              </label>
              {" "}
              <select id="appointmentDoctor" required defaultValue="">
                <option value="" disabled>
                  Select doctor
                </option>
              </select>
            </div>
            <p className="appointment-error" id="appointmentError"></p>
            <button type="submit" className="login-btn">
              {" Book Appointment "}
              <i className="fa-solid fa-calendar-check"></i>
            </button>
          </form>
        </div>
      </div>
      <div className="login-overlay" id="adminLogin">
        <div className="login-box">
          <button className="close-btn" id="closeLogin">
            ×
          </button>
          <div className="login-header">
            <div className="welcome-icon">
              <i className="fa-solid fa-heart"></i>
            </div>
            <h2>
              Welcome Back
            </h2>
            <p>
              Login to access the hospital management system
            </p>
          </div>
          <form id="adminLoginForm">
            <div className="login-input">
              <div className="input-icon">
                <i className="fa-solid fa-user"></i>
              </div>
              <input type="text" id="adminUsername" placeholder="Enter your username" required />
            </div>
            <div className="login-input">
              <div className="input-icon">
                <i className="fa-solid fa-user-doctor"></i>
              </div>
              <select id="adminRole" required defaultValue="">
                <option value="" disabled>
                  Select your role
                </option>
                <option value="patient">
                  Patient
                </option>
                <option value="doctor">
                  Doctor
                </option>
                <option value="admin">
                  Admin
                </option>
              </select>
            </div>
            <div className="login-input">
              <div className="input-icon">
                <i className="fa-solid fa-lock"></i>
              </div>
              <input type="password" id="adminPassword" placeholder="Enter your password" required />
              {" "}
              <i className="fa-solid fa-eye password-eye" id="togglePassword"></i>
            </div>
            <p className="login-error" id="loginError"></p>
            <button type="submit" className="login-btn">
              Login
            </button>
          </form>
        </div>
      </div>
      <div className="message-overlay" id="loginMessage">
        <div className="message-box">
          <button className="message-close" id="closeMessage">
            ×
          </button>
          <div className="message-icon">
            <i className="fa-solid fa-lock"></i>
          </div>
          <h2>
            Login Required
          </h2>
          <p>
            Please login first to book an appointment.
          </p>
          <button className="message-login-btn" id="messageLoginBtn">
            {" Login "}
            <i className="fa-solid fa-arrow-right"></i>
          </button>
        </div>
      </div>
    </LegacyPage>
  );
}
