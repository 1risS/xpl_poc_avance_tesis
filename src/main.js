import "./style.css";
import "./agent.js";
import { setupEditor } from "./editor.js";
import { setupSketch } from "./sketch.js";

// Initialize CodeMirror editor
setupEditor();

// Initialize P5 sketch
setupSketch();
