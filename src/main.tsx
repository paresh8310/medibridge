import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-devanagari";
import "@fontsource-variable/noto-sans-kannada";
import "./index.css";
import App from "./App";
import { supabaseConfigured } from "./lib/supabase";

const root = createRoot(document.getElementById("root")!);

if (!supabaseConfigured) {
  root.render(
    <div
      style={{
        fontFamily: "Inter, system-ui, sans-serif",
        maxWidth: "560px",
        margin: "80px auto",
        padding: "24px",
        lineHeight: 1.6,
        color: "#0E4A32",
      }}
    >
      <h1 style={{ fontSize: "20px", marginBottom: "12px" }}>
        This build is missing its settings
      </h1>
      <p>
        The app needs two values to start: <code>VITE_SUPABASE_URL</code> and{" "}
        <code>VITE_SUPABASE_ANON_KEY</code>.
      </p>
      <p>
        Add them in Vercel under Project Settings, then Environment Variables.
        After that, redeploy the project.
      </p>
    </div>,
  );
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
