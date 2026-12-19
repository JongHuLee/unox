import { createRoot } from "react-dom/client";
import "./globals.css";
import "./table.css";
import "./house.css";
import "./round.css";
import Home from "./page";

createRoot(document.getElementById("root")!).render(<Home />);
