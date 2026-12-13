// Converted from display.html. Markup is unchanged; page behaviour is in db.js, queue.js, display-inline.js.
import "../styles/display.css";
import "../styles/theme.css";
import LegacyPage from "../components/LegacyPage";

const SCRIPTS = [
  "/legacy/db.js",
  "/legacy/queue.js",
  "/legacy/display-inline.js",
];

export default function Display() {
  return (
    <LegacyPage allow="" scripts={SCRIPTS}>
      <header>
        <h1 className="logo">
          ✚ CureSync
        </h1>
        <div className="clock" id="clock"></div>
        <button id="fs" type="button">
          Full screen
        </button>
      </header>
      <h2 className="title">
        Now Serving
      </h2>
      <p className="sub">
        Please go to the doctor when your token is called.
      </p>
      <div className="grid" id="grid"></div>
      <footer id="upd">
        Updates automatically
      </footer>
    </LegacyPage>
  );
}
