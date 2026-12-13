// Converted from patient.html. Markup is unchanged; page behaviour is in db.js, auth.js, user.js, queue.js, rx.js, patient.js, smart.js.
import "../styles/patient.css";
import "../styles/theme.css";
import LegacyPage from "../components/LegacyPage";

const SCRIPTS = [
  "/legacy/db.js",
  "/legacy/auth.js",
  "/legacy/user.js",
  "/legacy/queue.js",
  "/legacy/rx.js",
  "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js",
  "/legacy/patient.js",
  "/legacy/smart.js",
];

export default function Patient() {
  return (
    <LegacyPage allow="patient,admin,receptionist" scripts={SCRIPTS}>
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
        <a href="patient.html" className="nav-items active">
          <i className="fa-solid fa-users"></i>
          {" "}
          <span>
            Patient
          </span>
        </a>
        <a href="doctor.html" className="nav-items">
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
      </div>
      <div className="panel">
        <div className="hero-banner">
          <div className="hero-text">
            <div className="greeting">
              <h3>
                {"Hello! Admin "}
                <span className="wave">
                  👋
                </span>
              </h3>
            </div>
            <p className="hero-subtitle">
              Welcome back! Here's your health overview.
            </p>
          </div>
          <div className="hero-icons">
            <span className="icon-badge">
              <i className="fa-solid fa-bell notification" id="notification"></i>
              {" "}
              <span className="dot"></span>
            </span>
            {" "}
            <span className="icon-badge">
              <i className="fa-regular fa-envelope notification" id="Message"></i>
              {" "}
              <span className="dot"></span>
            </span>
            <div className="profile">
              <img src="/admin.webp" id="Admin" width="46" height="46" />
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
      </div>
      <div className="appointment">
        <div className="progressbar">
          <h3>
            Appointment Progress
          </h3>
          <div className="step upcoming" id="AppBooked">
            <i className="fa-regular fa-calendar-check"></i>
            {" "}
            <strong>
              {" 1. Appointment"}
              <br />
              {" Booked "}
            </strong>
            {" "}
            <small>
              Upcoming
            </small>
          </div>
          <div className="step upcoming" id="InConsultation">
            <i className="fa-solid fa-user"></i>
            {" "}
            <strong>
              {" 2. In"}
              <br />
              {" Consultation "}
            </strong>
            {" "}
            <small>
              Upcoming
            </small>
          </div>
          <div className="step upcoming" id="FollowUp">
            <i className="fa-solid fa-clipboard-check"></i>
            {" "}
            <strong>
              {" 3. Follow"}
              <br />
              {" Up "}
            </strong>
            {" "}
            <small>
              Upcoming
            </small>
          </div>
          <div className="step upcoming" id="ConsultationCompleted">
            <i className="fa-regular fa-clipboard"></i>
            {" "}
            <strong>
              {" 4. Consultation"}
              <br />
              {" Completed "}
            </strong>
            {" "}
            <small>
              Upcoming
            </small>
          </div>
        </div>
      </div>
      <div className="quick-action">
        <a href="#" className="action-card" id="bookAppointment">
          <i className="fa-regular fa-calendar-check"></i>
          <div>
            <strong>
              Book Appointment
            </strong>
            <p>
              Schedule your next appointment
            </p>
          </div>
          <span>
            →
          </span>
        </a>
        <a href="#" className="action-card" id="myPrescriptionCard">
          <i className="fa-solid fa-file-prescription"></i>
          <div>
            <strong>
              My prescription
            </strong>
            {" "}
            <small>
              View your prescription!
            </small>
          </div>
          <span>
            →
          </span>
        </a>
        <a className="action-card coming-soon" aria-disabled="true" title="Coming soon">
          <i className="fa-solid fa-flask"></i>
          <div>
            <strong>
              {" Test Reports "}
              <em className="soon-badge">
                Coming soon
              </em>
            </strong>
            <p>
              Lab reports will appear here
            </p>
          </div>
          <span>
            →
          </span>
        </a>
        <a className="action-card coming-soon" aria-disabled="true" title="Coming soon">
          <i className="fa-solid fa-comments"></i>
          <div>
            <strong>
              {" Messages "}
              <em className="soon-badge">
                Coming soon
              </em>
            </strong>
            <p>
              Messaging your doctor is not available yet
            </p>
          </div>
          <span>
            →
          </span>
        </a>
      </div>
      <div className="Schedule" id="scheduleCard">
        <i className="fa-solid fa-calendar-day"></i>
        {" "}
        <small>
          No upcoming appointment
        </small>
      </div>
      <div className="patientdown">
        <div className="oldprescript">
          <div className="card-head">
            <strong>
              Recent Prescriptions
            </strong>
            {" "}
            <a href="#" className="view-all" id="viewAllRx">
              View All
            </a>
          </div>
          <div id="rxList"></div>
        </div>
        <div className="medicalhistory">
          <div className="card-head">
            <strong>
              Medical Records
            </strong>
            {" "}
            <button type="button" className="edit-records-btn" id="editMedicalBtn">
              <i className="fa-solid fa-pen"></i>
              {" Edit "}
            </button>
          </div>
          <div className="medical-row">
            <i className="fa-solid fa-notes-medical"></i>
            {" "}
            <strong>
              Allergies
            </strong>
            {" "}
            <small id="allergiesValue">
              No known allergies
            </small>
          </div>
          <div className="medical-row">
            <i className="fa-solid fa-droplet"></i>
            {" "}
            <strong>
              Blood Group
            </strong>
            {" "}
            <small id="bloodGroupValue">
              O+
            </small>
          </div>
          <div className="medical-row">
            <i className="fa-solid fa-ruler-vertical"></i>
            {" "}
            <strong>
              Height
            </strong>
            {" "}
            <small id="heightValue">
              165 cm
            </small>
          </div>
          <div className="medical-row">
            <i className="fa-solid fa-weight-scale"></i>
            {" "}
            <strong>
              Weight
            </strong>
            {" "}
            <small id="weightValue">
              58 kg
            </small>
          </div>
        </div>
      </div>
      <div className="appointment-modal" id="appointmentModal">
        <div className="appointment-box">
          <button type="button" className="close-btn" id="closeAppointment">
            ×
          </button>
          <h2 id="appointmentModalTitle">
            Book Appointment
          </h2>
          <form id="appointmentForm" noValidate>
            <input type="text" id="patientName" placeholder="Patient Name" />
            <input type="number" id="patientAge" placeholder="Age" />
            <select id="appointmentDoctor">
              <option value="">
                Select Doctor
              </option>
            </select>
            {" "}
            <small id="availHint" className="avail-hint"></small>
            <input type="date" id="appointmentDate" />
            <input type="time" id="appointmentTime" />
            <input type="text" id="appointmentReason" maxLength="80" placeholder="Reason for visit (e.g. fever, skin allergy)" />
            <p id="appointmentError"></p>
            <button type="submit" className="book-btn" id="appointmentSubmitBtn">
              Book Appointment
            </button>
          </form>
        </div>
      </div>
    </LegacyPage>
  );
}
