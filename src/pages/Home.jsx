// Converted from index_1.html. Markup is unchanged; page behaviour is in db.js, queue.js, home.js.
import "../styles/home.css";
import "../styles/theme.css";
import LegacyPage from "../components/LegacyPage";

const SCRIPTS = [
  "/legacy/db.js",
  "/legacy/queue.js",
  "/legacy/home.js",
];

export default function Home() {
  return (
    <LegacyPage allow="" scripts={SCRIPTS}>
      <header className="nav">
        <div className="in">
          <h1 className="logo">
            ✚ CureSync
          </h1>
          <nav className="links">
            <a href="#services" data-i18n="n1">
              Services
            </a>
            <a href="#about" data-i18n="n5">
              About
            </a>
            <a href="#facilities" data-i18n="n6">
              Facilities
            </a>
            <a href="#how" data-i18n="n2">
              How it works
            </a>
            <a href="#doctors" data-i18n="n3">
              Doctors
            </a>
            <a href="#track" data-i18n="n4">
              Track token
            </a>
            <a href="#contact" data-i18n="n7">
              Contact
            </a>
          </nav>
          <div className="nav-actions">
            <button className="btn out sm" id="langBtn" type="button" aria-label="Change language">
              हिन्दी
            </button>
            {" "}
            <button className="btn line" id="patientBtn">
              <i className="fa-solid fa-user"></i>
              {" My appointments"}
            </button>
            {" "}
            <button className="btn line" id="staffBtn">
              <i className="fa-solid fa-user-lock"></i>
              {" Staff login"}
            </button>
            {" "}
            <button className="btn pulse hidden" id="goDash">
              Open my page
            </button>
          </div>
        </div>
      </header>
      <section className="hero">
        <div className="in">
          <div>
            <h1 data-i18n="h1a">
              Healthcare for Good
            </h1>
            <h1 data-i18n="h1b">
              Today. Tomorrow. Always
            </h1>
            <p data-i18n="hp">
              Choose your doctor, book a time and get a queue token in under a minute. No forms on paper, no crowded waiting.
            </p>
            <div className="cta">
              <a className="btn pulse big" href="#book" data-i18n="c1">
                Book an appointment
              </a>
              <a className="btn out big" href="#track" data-i18n="c2">
                Track my token
              </a>
            </div>
            <div className="stats">
              <div>
                <b>
                  1 min
                </b>
                <span>
                  to book online
                </span>
              </div>
              <div>
                <b>
                  24×7
                </b>
                <span>
                  emergency desk
                </span>
              </div>
              <div>
                <b>
                  Live
                </b>
                <span>
                  queue tokens
                </span>
              </div>
            </div>
          </div>
          <div className="art">
            <svg viewBox="0 0 200 200" aria-hidden="true">
              <circle cx="100" cy="102" r="88" fill="#d6f3e7"></circle>
              <path d="M38 196c0-52 30-76 62-76s62 24 62 76z" fill="#5fd49b" stroke="#1b1b1b" strokeWidth="4" strokeLinejoin="round"></path>
              <path d="M84 124l16 28 16-28" fill="#fff" stroke="#1b1b1b" strokeWidth="4" strokeLinejoin="round"></path>
              <ellipse cx="100" cy="78" rx="28" ry="34" fill="#fcd5c8" stroke="#1b1b1b" strokeWidth="4"></ellipse>
              <path d="M76 134c-8 30 12 42 24 30 12 12 32 0 24-30" fill="none" stroke="#1b1b1b" strokeWidth="4" strokeLinecap="round"></path>
              <circle cx="100" cy="164" r="6" fill="#fff" stroke="#1b1b1b" strokeWidth="4"></circle>
              <path d="M40 60h20M50 50v20" stroke="#1b1b1b" strokeWidth="14" strokeLinecap="round"></path>
              <path d="M40 60h20M50 50v20" stroke="#5fd49b" strokeWidth="7" strokeLinecap="round"></path>
            </svg>
            <div className="chip t">
              <span>
                Your token
              </span>
              <b>
                A-028
              </b>
            </div>
            <div className="chip d">
              <i></i>
              <div>
                <b>
                  Dr. Ananya Sharma
                </b>
                Cardiology · Available
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="sec" id="services">
        <h2 data-i18n="sH">
          How can we help you today?
        </h2>
        <p className="lead" data-i18n="sL">
          Pick a service and we’ll fill in the form for you.
        </p>
        <div className="svc-grid">
          <button type="button" className="sc" data-spec="">
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="30" fill="#e9fbf3"></circle>
              <path d="M12 62c0-16 9-24 20-24s20 8 20 24z" fill="#5fd49b" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></path>
              <ellipse cx="32" cy="24" rx="9" ry="11" fill="#fcd5c8" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></ellipse>
              <path d="M14 20h10M19 15v10" stroke="#1b1b1b" strokeWidth="6" strokeLinecap="round"></path>
              <path d="M14 20h10M19 15v10" stroke="#5fd49b" strokeWidth="3" strokeLinecap="round"></path>
            </svg>
            Health Checkups
            <small>
              {"Routine & full-body"}
            </small>
          </button>
          {" "}
          <button type="button" className="sc" data-spec="Cardiology">
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="30" fill="#e9fbf3"></circle>
              <path d="M32 52C12 38 10 24 20 18c6-3 11 1 12 5 1-4 6-8 12-5 10 6 8 20-12 34z" fill="#ff8f8f" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></path>
              <path d="M18 34h8l4-7 5 12 3-5h8" fill="none" stroke="#1b1b1b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"></path>
            </svg>
            Cardiology
            <small>
              Heart care
            </small>
          </button>
          {" "}
          <button type="button" className="sc" data-spec="Orthopaedics">
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="30" fill="#e9fbf3"></circle>
              <g transform="rotate(-40 32 32)">
                <rect x="16" y="27" width="32" height="10" fill="#fff" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></rect>
                <circle cx="14" cy="26" r="6" fill="#fff" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></circle>
                <circle cx="14" cy="38" r="6" fill="#fff" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></circle>
                <circle cx="50" cy="26" r="6" fill="#fff" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></circle>
                <circle cx="50" cy="38" r="6" fill="#fff" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></circle>
                <rect x="16" y="28" width="32" height="8" fill="#fff"></rect>
              </g>
            </svg>
            Orthopaedics
            <small>
              {"Bones & joints"}
            </small>
          </button>
          {" "}
          <button type="button" className="sc" data-spec="Paediatrics">
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="30" fill="#e9fbf3"></circle>
              <path d="M14 62c0-14 8-20 18-20s18 6 18 20z" fill="#ffd966" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></path>
              <circle cx="32" cy="26" r="11" fill="#fcd5c8" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></circle>
              <path d="M21 22c2-9 20-9 22 0-6-4-16-4-22 0z" fill="#6b4a2f" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></path>
              <circle cx="28" cy="27" r="1.6" fill="#1b1b1b"></circle>
              <circle cx="36" cy="27" r="1.6" fill="#1b1b1b"></circle>
              <path d="M29 32c2 2 4 2 6 0" fill="none" stroke="#1b1b1b" strokeWidth="2" strokeLinecap="round"></path>
            </svg>
            Paediatrics
            <small>
              Child health
            </small>
          </button>
          {" "}
          <a className="sc" href="tel:112">
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="30" fill="#e9fbf3"></circle>
              <path d="M8 24h30l10 10v12H8z" fill="#fff" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></path>
              <path d="M38 24l10 10H38z" fill="#bfe3ff" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></path>
              <path d="M20 28v10M15 33h10" stroke="#e0524f" strokeWidth="4" strokeLinecap="round"></path>
              <circle cx="19" cy="47" r="5" fill="#fff" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></circle>
              <circle cx="40" cy="47" r="5" fill="#fff" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round"></circle>
            </svg>
            Emergency 24×7
            <small>
              Call 112
            </small>
          </a>
        </div>
      </section>
      <section className="sec" id="about">
        <h2 data-i18n="aboutTitle">Care, coordinated around you</h2>
        <p className="lead" data-i18n="aboutLead">CureSync brings appointments, care teams, patient queues and billing into one clear experience.</p>
        <div className="steps">
          <div className="step"><em>01</em><b data-i18n="aboutOne">Connected care</b><span data-i18n="aboutOneText">Appointment and patient information stays organized across the care journey.</span></div>
          <div className="step"><em>02</em><b data-i18n="aboutTwo">Clear communication</b><span data-i18n="aboutTwoText">Patients can follow their queue token while teams see the live visit status.</span></div>
          <div className="step"><em>03</em><b data-i18n="aboutThree">Transparent billing</b><span data-i18n="aboutThreeText">Consultation and inpatient bed charges are calculated from recorded visit details.</span></div>
        </div>
      </section>
      <section className="sec" id="facilities">
        <h2 data-i18n="facilityTitle">Hospital services, better connected</h2>
        <p className="lead" data-i18n="facilityLead">A coordinated view of the services and workflows that support patient care.</p>
        <div className="svc-grid">
          <div className="sc"><i className="fa-solid fa-user-doctor"></i><b data-i18n="facilityOne">Outpatient consultations</b><small data-i18n="facilityOneText">Doctor appointments and visit queues.</small></div>
          <div className="sc"><i className="fa-solid fa-bed-pulse"></i><b data-i18n="facilityTwo">Inpatient beds</b><small data-i18n="facilityTwoText">Ward allocation, admission and discharge tracking.</small></div>
          <div className="sc"><i className="fa-solid fa-file-invoice-dollar"></i><b data-i18n="facilityThree">Billing support</b><small data-i18n="facilityThreeText">Consultation, bed and additional charge records.</small></div>
          <div className="sc"><i className="fa-solid fa-display"></i><b data-i18n="facilityFour">Waiting-room updates</b><small data-i18n="facilityFourText">A shared live token display for patients.</small></div>
        </div>
      </section>
      <section className="sec" id="helper">
        <h2>
          Not sure who to see?
        </h2>
        <p className="lead">
          Describe how you feel and we’ll point you to the right speciality.
        </p>
        <form className="trk sym" id="symForm">
          <input id="symIn" placeholder="e.g. knee pain when climbing stairs" aria-label="Describe your symptoms" autoComplete="off" />
          <button className="btn pulse" type="submit">
            Suggest a doctor
          </button>
        </form>
        <div className="trk-out" id="symOut" role="status"></div>
      </section>
      <section className="sec" id="how">
        <h2 data-i18n="wH">
          How it works
        </h2>
        <p className="lead" data-i18n="wL">
          From booking to consultation in three steps.
        </p>
        <div className="steps">
          <div className="step">
            <em>
              1
            </em>
            <b>
              Book online
            </b>
            <span>
              Share your details and pick a doctor, date and time.
            </span>
          </div>
          <div className="step">
            <em>
              2
            </em>
            <b>
              Get your token
            </b>
            <span>
              Your queue token and live status appear on your patient page.
            </span>
          </div>
          <div className="step">
            <em>
              3
            </em>
            <b>
              See the doctor
            </b>
            <span>
              Arrive when your token is near. Your doctor sees you in order.
            </span>
          </div>
        </div>
      </section>
      <section className="sec" id="doctors">
        <h2 data-i18n="dH">
          Our doctors
        </h2>
        <p className="lead" data-i18n="dL">
          Tap a doctor to start booking with them.
        </p>
        <div className="docs">
          <button type="button" className="dc" data-spec="Cardiology" data-doc="Dr. Ananya Sharma">
            <div className="av">
              A
            </div>
            <b>
              Dr. Ananya Sharma
            </b>
            <small>
              Cardiology
            </small>
            <span className="now">
              <i></i>
              Available today
            </span>
            <span className="go">
              Book with her
            </span>
          </button>
          {" "}
          <button type="button" className="dc" data-spec="Orthopaedics" data-doc="Dr. Rahul Mehta">
            <div className="av">
              R
            </div>
            <b>
              Dr. Rahul Mehta
            </b>
            <small>
              Orthopaedics
            </small>
            <span className="now">
              <i></i>
              Available today
            </span>
            <span className="go">
              Book with him
            </span>
          </button>
          {" "}
          <button type="button" className="dc" data-spec="Paediatrics" data-doc="Dr. Priya Kapoor">
            <div className="av">
              P
            </div>
            <b>
              Dr. Priya Kapoor
            </b>
            <small>
              Paediatrics
            </small>
            <span className="now">
              <i></i>
              Available today
            </span>
            <span className="go">
              Book with her
            </span>
          </button>
        </div>
      </section>
      <section className="sec" id="track">
        <h2 data-i18n="tH">
          Track your token
        </h2>
        <p className="lead" data-i18n="tL">
          Enter your token to see your place in the queue.
        </p>
        <form className="trk" id="trkForm">
          <input id="trkIn" placeholder="e.g. A-028" aria-label="Queue token" autoComplete="off" />
          <button className="btn pulse" type="submit">
            Check status
          </button>
        </form>
        <div className="trk-out" id="trkOut" role="status"></div>
      </section>
      <section className="sec" id="faq">
        <h2>
          Common questions
        </h2>
        <p className="lead">
          Quick answers before you book.
        </p>
        <div className="faq">
          <details>
            <summary>
              Do I need an account to book?
            </summary>
            <p>
              No. Fill in your details and you are signed in under your name, with your own patient page showing your token and status.
            </p>
          </details>
          <details>
            <summary>
              How will I know when it is my turn?
            </summary>
            <p>
              Your patient page and the Track your token box show your position in the queue and how many patients are ahead of you.
            </p>
          </details>
          <details>
            <summary>
              What if it is an emergency?
            </summary>
            <p>
              Do not book online. Call 112 or use the Emergency 24×7 card above.
            </p>
          </details>
        </div>
      </section>
      <section className="band" id="book">
        <h2 data-i18n="bH">
          Book your appointment
        </h2>
        <p className="lead" data-i18n="bL">
          Fields marked * are required.
        </p>
        <main>
          <div className="card">
            <div id="formWrap">
              <h2>
                Patient details
              </h2>
              <p className="sub">
                Fields marked * are required.
              </p>
              <form id="bookForm" noValidate>
                <div className="grid">
                  <div>
                    <label htmlFor="name">
                      Full name *
                    </label>
                    <input id="name" autoComplete="name" />
                    <div className="err" data-for="name"></div>
                  </div>
                  <div>
                    <label htmlFor="phone">
                      Mobile number *
                    </label>
                    <input id="phone" type="tel" inputMode="numeric" placeholder="10-digit number" />
                    <div className="err" data-for="phone"></div>
                  </div>
                  <div>
                    <label htmlFor="age">
                      Age *
                    </label>
                    <input id="age" type="number" min="1" max="120" />
                    <div className="err" data-for="age"></div>
                  </div>
                  <div>
                    <label htmlFor="gender">
                      Gender *
                    </label>
                    {" "}
                    <select id="gender">
                      <option value="">
                        Select
                      </option>
                      <option>
                        Female
                      </option>
                      <option>
                        Male
                      </option>
                      <option>
                        Other
                      </option>
                    </select>
                    <div className="err" data-for="gender"></div>
                  </div>
                  <div>
                    <label htmlFor="spec">
                      Speciality *
                    </label>
                    <select id="spec"></select>
                    <div className="err" data-for="spec"></div>
                  </div>
                  <div>
                    <label htmlFor="doctor">
                      Doctor *
                    </label>
                    <select id="doctor">
                      <option value="">
                        Select speciality first
                      </option>
                    </select>
                    <div className="err" data-for="doctor"></div>
                  </div>
                  <div>
                    <label htmlFor="date">
                      Preferred date *
                    </label>
                    <input id="date" type="date" />
                    <div className="err" data-for="date"></div>
                  </div>
                  <div>
                    <label htmlFor="time">
                      Preferred time *
                    </label>
                    <input id="time" type="time" />
                    <div className="chips" id="chips" aria-label="Quick time picks"></div>
                    <div className="err" data-for="time"></div>
                  </div>
                  <div className="full">
                    <label htmlFor="reason">
                      Reason for visit
                    </label>
                    <textarea id="reason" placeholder="Symptoms or anything the doctor should know" />
                  </div>
                </div>
                <div className="actions">
                  <button className="btn pulse" type="submit">
                    Book appointment
                  </button>
                  {" "}
                  <span className="note">
                    Your details are shared only with the hospital team.
                  </span>
                </div>
              </form>
            </div>
            <div id="done" className="ok hidden" role="status">
              <h3>
                Appointment booked
              </h3>
              <p style={{ margin: "0" }}>
                Your queue token
              </p>
              <div className="token" id="tokenOut"></div>
              <dl id="summary"></dl>
              <div className="actions">
                <button className="btn" id="again">
                  Book another
                </button>
              </div>
            </div>
          </div>
        </main>
      </section>
      <a className="sos" href="tel:112" aria-label="Emergency, call 112">
        🚑 Emergency 112
      </a>
      <section className="sec" id="contact">
        <h2 data-i18n="contactTitle">We're here to help</h2>
        <p className="lead" data-i18n="contactLead">For appointments and general enquiries, use the online booking form or visit the hospital reception desk.</p>
        <div className="contact-actions">
          <a className="btn big" href="#book" data-i18n="contactBook">Book an appointment</a>
          <a className="btn out big" href="tel:112" data-i18n="contactEmergency">Emergency: call 112</a>
        </div>
        <p className="note" data-i18n="contactNote">Add the hospital's verified address and reception number here before publishing.</p>
      </section>
      <footer>
        <b>
          CureSync
        </b>
        {" · Emergency? Call "}
        <b>
          112
        </b>
        {" · Open every day · "}
        <a href="display.html" style={{ color: "#9aa0cc" }}>
          Waiting-room display
        </a>
        {" · © 2026"}
      </footer>
      <div className="overlay" id="loginOverlay">
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="lt">
          <button className="x" id="closeLogin" aria-label="Close">
            ×
          </button>
          <h2 id="lt">
            Staff login
          </h2>
          <p className="sub" style={{ margin: "0" }}>
            For hospital staff only.
          </p>
          <div className="tabs" role="tablist">
            <button type="button" className="on" data-role="doctor">
              Doctor
            </button>
            {" "}
            <button type="button" data-role="receptionist">
              Receptionist
            </button>
            {" "}
            <button type="button" data-role="admin">
              Admin
            </button>
          </div>
          <form id="loginForm" noValidate>
            <div className="field" id="docField">
              <label htmlFor="docName">
                Doctor
              </label>
              <select id="docName"></select>
            </div>
            <div className="field hidden" id="recField">
              <label htmlFor="recName">
                Username
              </label>
              <input id="recName" autoComplete="username" />
            </div>
            <div className="field pw">
              <label htmlFor="pass">
                Password
              </label>
              <input id="pass" type="password" autoComplete="current-password" />
              <i className="fa-solid fa-eye" id="eye"></i>
            </div>
            <div className="err" id="loginErr" role="alert"></div>
            <button className="btn" type="submit" style={{ width: "100%" }}>
              Log in
            </button>
            <p className="note" id="hint" style={{ marginBottom: "0" }}></p>
          </form>
        </div>
      </div>
      <div className="overlay" id="patientOverlay">
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="pt">
          <button className="x" id="closePatient" aria-label="Close">
            ×
          </button>
          <h2 id="pt">
            My appointments
          </h2>
          <p className="sub" style={{ margin: "0" }}>
            Already booked? Enter the name and mobile number you booked with to open your patient page.
          </p>
          <form id="patientForm" noValidate style={{ marginTop: "16px" }}>
            <div className="field">
              <label htmlFor="pName">
                Full name
              </label>
              <input id="pName" autoComplete="name" />
            </div>
            <div className="field">
              <label htmlFor="pPhone">
                Mobile number
              </label>
              <input id="pPhone" type="tel" inputMode="numeric" autoComplete="tel" />
            </div>
            <div className="err" id="patientErr" role="alert"></div>
            <button className="btn" type="submit" style={{ width: "100%" }}>
              Open my page
            </button>
          </form>
        </div>
      </div>
    </LegacyPage>
  );
}
