import { createRoot } from "react-dom/client";
import Sistema from "./App.jsx";
import { iniciar } from "./nuvem.js";
import "./estilo.css";

iniciar();
createRoot(document.getElementById("app")).render(<Sistema />);
