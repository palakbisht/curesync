import { createRoot } from "react-dom/client";
import "./styles/base.css";

// Every page (index.html, beds.html, ...) mounts its React component here.
export default function mountPage(Page) {
  createRoot(document.getElementById("root")).render(<Page />);
}
