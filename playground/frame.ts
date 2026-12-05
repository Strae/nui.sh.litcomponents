// Loaded by demos rendered inside iframes (e.g. app-shell): same theme and components.
import { applyBaseline, createTheme } from "../src/theme";
import "../src";

createTheme({}, { storageKey: "nlc-playground-scheme" }).apply();
applyBaseline();
