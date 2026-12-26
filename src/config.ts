/**
 * Project Thrive — runtime configuration.
 *
 * SHEET_ENDPOINT is where application submissions are sent: a Google Apps
 * Script web-app URL (see README.md and Code.gs).
 *
 * Deployment workflow (pick ONE):
 *  1. No-rebuild option (recommended): paste the URL into the
 *     `sheetEndpoint` value in the plain-JavaScript `config.js` file at the
 *     project root. That file is loaded by the browser at runtime, so no
 *     TypeScript rebuild is needed.
 *  2. Or paste the URL into SHEET_ENDPOINT below and run `npm run build`.
 *
 * While the value is still the "PASTE_LINK_HERE" placeholder, the
 * application form shows an "Applications are not open yet" message and
 * does not attempt to submit.
 */
export const SHEET_ENDPOINT =
  "https://script.google.com/macros/s/AKfycbwfwa-ZBoeNwhcXs3bz6o9uFUAhZxw8tDbZZpfOdoh95KPYPo_hUd_4XV4RR3Rd8E4w/exec";

export const ENDPOINT_PLACEHOLDER = "PASTE_LINK_HERE";

interface ProjectThriveRuntimeConfig {
  sheetEndpoint?: unknown;
}

declare global {
  interface Window {
    ProjectThriveConfig?: ProjectThriveRuntimeConfig;
  }
}

/** True when the endpoint has not been configured yet. */
export function isPlaceholderEndpoint(endpoint: string): boolean {
  const value = endpoint.trim();
  return value === "" || value === ENDPOINT_PLACEHOLDER || value.includes(ENDPOINT_PLACEHOLDER);
}

/**
 * Resolve the effective endpoint: a real URL set in the runtime
 * `config.js` wins; otherwise fall back to the compiled SHEET_ENDPOINT.
 */
export function getSheetEndpoint(): string {
  if (typeof window !== "undefined") {
    const runtime = window.ProjectThriveConfig?.sheetEndpoint;
    if (typeof runtime === "string" && !isPlaceholderEndpoint(runtime)) {
      return runtime.trim();
    }
  }
  return SHEET_ENDPOINT;
}
