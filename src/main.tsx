import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { handleLocalApiRequest } from "./lib/localApiRouter";
import { initLocalEngine } from "./lib/localEngine";
import { getNetworkMode, shouldUseLocalApiRouter } from "./lib/networkMode";

const networkMode = getNetworkMode();
localStorage.setItem(
  "lifex_network_mode",
  networkMode === "remote" ? "online" : "autonomous",
);

if (shouldUseLocalApiRouter()) {
  const originalFetch = window.fetch.bind(window);
  window.fetch = async function (input: RequestInfo | URL, init?: RequestInit) {
    const url = typeof input === "string" ? input : (input as Request).url;
    if (url.includes("/api/")) {
      return handleLocalApiRequest(url, init);
    }
    return originalFetch(input, init);
  };
}

async function bootstrap() {
  if (shouldUseLocalApiRouter()) {
    await initLocalEngine();
  }

  if ("serviceWorker" in navigator) {
    try {
      await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    } catch (e) {
      console.warn("Service worker registration failed:", e);
    }
  }

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

bootstrap();
