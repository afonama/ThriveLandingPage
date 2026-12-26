/**
 * Project Thrive — application form.
 *
 * Validation (pure, exported for testing), accessible error reporting
 * (inline errors + a focused error summary), duplicate-submit prevention,
 * honeypot spam trap, and submission to a Google Apps Script web app via
 * URLSearchParams (no CORS preflight; the page can read the JSON result).
 */
import { getSheetEndpoint, isPlaceholderEndpoint } from "./config.js";

/* --------------------------------------------------------------- Types */

export interface ApplicationValues {
  fullName: string;
  phone: string;
  email: string;
  location: string;
  age18OrOlder: string;
  highestEducation: string;
  currentStatus: string;
  previousExperience: string;
  whyInterested: string;
  scenarioResponse: string;
  commitTraining: string;
  deviceInternetAccess: string;
  assessmentGraduationAvailability: string;
  placementConsideration: string;
  placementAvailability: string;
  declaration: string;
  /** Honeypot — must stay empty. Never sent to the sheet. */
  website: string;
}

export type ApplicationField = Exclude<keyof ApplicationValues, "website">;
export type ApplicationErrors = Partial<Record<ApplicationField, string>>;

export const FIELD_ORDER: ApplicationField[] = [
  "fullName",
  "phone",
  "email",
  "location",
  "age18OrOlder",
  "highestEducation",
  "currentStatus",
  "previousExperience",
  "whyInterested",
  "scenarioResponse",
  "commitTraining",
  "deviceInternetAccess",
  "assessmentGraduationAvailability",
  "placementConsideration",
  "placementAvailability",
  "declaration",
];

/** Fields answered with a radio group (error/focus handling differs). */
export const RADIO_FIELDS: ApplicationField[] = [
  "age18OrOlder",
  "previousExperience",
  "commitTraining",
  "deviceInternetAccess",
  "assessmentGraduationAvailability",
  "placementConsideration",
  "placementAvailability",
];

const FIELD_LABELS: Record<ApplicationField, string> = {
  fullName: "Full name",
  phone: "Phone number (WhatsApp)",
  email: "Email address",
  location: "Current location (City and State)",
  age18OrOlder: "18 years or older",
  highestEducation: "Highest educational qualification",
  currentStatus: "Current status",
  previousExperience: "Previous experience",
  whyInterested: "Why you are interested",
  scenarioResponse: "How you would respond to the learner",
  commitTraining: "Commitment to the one-month training",
  deviceInternetAccess: "Device and internet access",
  assessmentGraduationAvailability: "In-person assessment and graduation availability",
  placementConsideration: "Consideration for the two-month placement",
  placementAvailability: "Availability for the full two-month placement",
  declaration: "Declaration",
};

/* ----------------------------------------------------------- Validation */

/**
 * Pure validation of application values. Returns a map of field -> error
 * message. An empty object means the values are valid.
 */
export function validateApplication(values: ApplicationValues): ApplicationErrors {
  const errors: ApplicationErrors = {};
  const require_ = (field: ApplicationField, message: string): boolean => {
    if (values[field].trim() === "") {
      errors[field] = message;
      return false;
    }
    return true;
  };

  require_("fullName", "Please enter your full name.");

  if (require_("phone", "Please enter your phone number.")) {
    const phone = values.phone.trim();
    const digits = phone.replace(/\D/g, "");
    if (!/^[+()\-.\s\d]+$/.test(phone) || digits.length < 7 || digits.length > 15) {
      errors.phone = "Please enter a valid phone number, including your country code.";
    }
  }

  if (require_("email", "Please enter your email address.")) {
    const email = values.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      errors.email = "Please enter a valid email address, for example: name@example.com.";
    }
  }

  require_("location", "Please enter your city and state.");
  require_("age18OrOlder", "Please choose Yes or No.");
  require_("highestEducation", "Please choose your highest qualification.");
  require_("currentStatus", "Please choose an option.");
  require_("previousExperience", "Please choose an option.");
  require_("whyInterested", "Please tell us why you are interested in this training.");
  require_("scenarioResponse", "Please tell us how you would respond.");
  require_("commitTraining", "Please choose Yes or No.");
  require_("deviceInternetAccess", "Please choose an option.");
  require_("assessmentGraduationAvailability", "Please choose an option.");
  require_("placementConsideration", "Please choose an option.");
  require_("placementAvailability", "Please choose an option.");

  if (values.declaration !== "Yes") {
    errors.declaration = "Please check the box before sending the form.";
  }

  return errors;
}

/** Build the URL-encoded body sent to the Apps Script endpoint. */
export function buildSubmissionParams(values: ApplicationValues): URLSearchParams {
  const params = new URLSearchParams();
  for (const field of FIELD_ORDER) {
    params.set(field, values[field].trim());
  }
  return params;
}

/* ------------------------------------------------------------ DOM wiring */

const SUCCESS_MESSAGE =
  "Thank you — your application has been submitted successfully. We will be in touch using the contact details you provided.";
const ERROR_MESSAGE =
  "Sorry — something went wrong while submitting your application. Please check your connection and try again. Your information is still in the form, so you will not need to type it again.";
const NOT_OPEN_MESSAGE =
  "Applications are not open yet. Please check back soon — the application form will be ready to receive applications shortly.";

function initApplicationForm(): void {
  const form = document.getElementById("apply-form") as HTMLFormElement | null;
  if (!form) return;

  const submitButton = document.getElementById("submit-button") as HTMLButtonElement | null;
  const submitLabel = document.getElementById("submit-label");
  const submitSpinner = document.getElementById("submit-spinner");
  const statusBox = document.getElementById("form-status") as HTMLElement | null;
  const statusText = document.getElementById("form-status-text");
  const errorSummary = document.getElementById("error-summary") as HTMLElement | null;
  const errorSummaryList = document.getElementById("error-summary-list");
  const notOpenNotice = document.getElementById("not-open-notice");
  if (!submitButton || !submitLabel || !statusBox || !statusText || !errorSummary || !errorSummaryList) {
    return;
  }
  statusBox.tabIndex = -1;

  let isSubmitting = false;

  /* -------------------------------------------------------- Value reads */

  const textValue = (id: string): string => {
    const el = document.getElementById(id);
    return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement
      ? el.value
      : "";
  };

  const radioValue = (name: string): string => {
    const checked = form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`);
    return checked?.value ?? "";
  };

  const getValues = (): ApplicationValues => ({
    fullName: textValue("fullName"),
    phone: textValue("phone"),
    email: textValue("email"),
    location: textValue("location"),
    age18OrOlder: radioValue("age18OrOlder"),
    highestEducation: textValue("highestEducation"),
    currentStatus: textValue("currentStatus"),
    previousExperience: radioValue("previousExperience"),
    whyInterested: textValue("whyInterested"),
    scenarioResponse: textValue("scenarioResponse"),
    commitTraining: radioValue("commitTraining"),
    deviceInternetAccess: radioValue("deviceInternetAccess"),
    assessmentGraduationAvailability: radioValue("assessmentGraduationAvailability"),
    placementConsideration: radioValue("placementConsideration"),
    placementAvailability: radioValue("placementAvailability"),
    declaration: document.getElementById("declaration") instanceof HTMLInputElement &&
      (document.getElementById("declaration") as HTMLInputElement).checked
        ? "Yes"
        : "",
    website: textValue("website"),
  });

  /* ---------------------------------------------------- Error rendering */

  // Remember each control's original aria-describedby so hints survive.
  const originalDescribedBy = new Map<Element, string | null>();
  const remember = (el: Element | null): void => {
    if (el && !originalDescribedBy.has(el)) {
      originalDescribedBy.set(el, el.getAttribute("aria-describedby"));
    }
  };

  const focusTargetFor = (field: ApplicationField): HTMLElement | null => {
    if (RADIO_FIELDS.includes(field)) {
      return form.querySelector<HTMLElement>(`input[name="${field}"]`);
    }
    return document.getElementById(field);
  };

  const describedByTargetsFor = (field: ApplicationField): Element[] => {
    if (RADIO_FIELDS.includes(field)) {
      const fieldset = document.getElementById(`${field}-fieldset`);
      const radios = Array.from(form.querySelectorAll(`input[name="${field}"]`));
      return [fieldset, ...radios].filter((el): el is Element => el !== null);
    }
    const control = document.getElementById(field);
    return control ? [control] : [];
  };

  const setDescribedBy = (el: Element, errorId: string | null): void => {
    remember(el);
    const original = originalDescribedBy.get(el);
    const parts = [original, errorId].filter(
      (part): part is string => typeof part === "string" && part.trim() !== "",
    );
    if (parts.length > 0) el.setAttribute("aria-describedby", [...new Set(parts)].join(" "));
    else el.removeAttribute("aria-describedby");
  };

  const showFieldError = (field: ApplicationField, message: string): void => {
    const errorEl = document.getElementById(`${field}-error`);
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }
    for (const el of describedByTargetsFor(field)) {
      el.setAttribute("aria-invalid", "true");
      setDescribedBy(el, `${field}-error`);
    }
  };

  const clearFieldError = (field: ApplicationField): void => {
    const errorEl = document.getElementById(`${field}-error`);
    if (errorEl) {
      errorEl.textContent = "";
      errorEl.hidden = true;
    }
    for (const el of describedByTargetsFor(field)) {
      el.removeAttribute("aria-invalid");
      setDescribedBy(el, null);
    }
  };

  const clearAllErrors = (): void => {
    for (const field of FIELD_ORDER) clearFieldError(field);
  };

  const hideErrorSummary = (): void => {
    errorSummary.hidden = true;
    errorSummaryList.innerHTML = "";
  };

  const showErrorSummary = (errors: ApplicationErrors): void => {
    errorSummaryList.innerHTML = "";
    for (const field of FIELD_ORDER) {
      const message = errors[field];
      if (!message) continue;
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = `#${field}`;
      link.textContent = `${FIELD_LABELS[field]}: ${message}`;
      link.addEventListener("click", (event) => {
        event.preventDefault();
        focusTargetFor(field)?.focus();
      });
      item.appendChild(link);
      errorSummaryList.appendChild(item);
    }
    errorSummary.hidden = false;
    errorSummary.focus();
  };

  const showStatus = (kind: "success" | "error" | "notice", message: string): void => {
    statusBox.className = `form-status form-status--${kind}`;
    statusText.textContent = message;
    statusBox.hidden = false;
  };

  const hideStatus = (): void => {
    statusBox.hidden = true;
    statusText.textContent = "";
  };

  const setSubmitting = (submitting: boolean): void => {
    isSubmitting = submitting;
    submitButton.disabled = submitting;
    submitButton.classList.toggle("is-loading", submitting);
    form.setAttribute("aria-busy", String(submitting));
    if (submitSpinner) submitSpinner.hidden = !submitting;
    submitLabel.textContent = submitting ? "Submitting…" : "Submit Application";
  };

  /* ------------------------------------------------- Live revalidation */

  const fieldFromEventTarget = (target: EventTarget | null): ApplicationField | null => {
    if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLTextAreaElement) && !(target instanceof HTMLSelectElement)) {
      return null;
    }
    const name = target.name as ApplicationField;
    return (FIELD_ORDER as string[]).includes(name) ? name : null;
  };

  const revalidateField = (field: ApplicationField): void => {
    const errorEl = document.getElementById(`${field}-error`);
    if (!errorEl || errorEl.hidden) return; // only re-check fields already flagged
    const message = validateApplication(getValues())[field];
    if (message) showFieldError(field, message);
    else clearFieldError(field);
    // Hide the summary once nothing is flagged any more.
    const anyVisible = FIELD_ORDER.some((f) => {
      const el = document.getElementById(`${f}-error`);
      return el && !el.hidden;
    });
    if (!anyVisible) hideErrorSummary();
  };

  form.addEventListener("input", (event) => {
    const field = fieldFromEventTarget(event.target);
    if (field) revalidateField(field);
  });
  form.addEventListener("change", (event) => {
    const field = fieldFromEventTarget(event.target);
    if (field) revalidateField(field);
  });
  form.addEventListener("blur", (event) => {
    const field = fieldFromEventTarget(event.target);
    if (field) revalidateField(field);
  }, true);

  /* ---------------------------------------------------------- Submission */

  // While the endpoint is still the placeholder, tell people up front.
  if (notOpenNotice && isPlaceholderEndpoint(getSheetEndpoint())) {
    notOpenNotice.hidden = false;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isSubmitting) return; // duplicate-submit prevention

    hideStatus();
    hideErrorSummary();
    clearAllErrors();

    const values = getValues();

    // Honeypot: silently pretend success; bots get no signal, no data saved.
    if (values.website.trim() !== "") {
      form.reset();
      showStatus("success", SUCCESS_MESSAGE);
      statusBox.focus();
      return;
    }

    const errors = validateApplication(values);
    if (Object.keys(errors).length > 0) {
      for (const field of FIELD_ORDER) {
        const message = errors[field];
        if (message) showFieldError(field, message);
      }
      showErrorSummary(errors);
      return;
    }

    const endpoint = getSheetEndpoint();
    if (isPlaceholderEndpoint(endpoint)) {
      if (notOpenNotice) notOpenNotice.hidden = false;
      showStatus("notice", NOT_OPEN_MESSAGE);
      statusBox.focus();
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        },
        body: buildSubmissionParams(values),
      });

      let data: { status?: unknown; message?: unknown } | null = null;
      try {
        data = (await response.json()) as { status?: unknown; message?: unknown };
      } catch {
        data = null;
      }

      if (!response.ok || !data || data.status !== "success") {
        const serverMessage =
          data && typeof data.message === "string" && data.message.trim() !== ""
            ? data.message
            : null;
        throw new Error(serverMessage ?? `Submission failed (${response.status})`);
      }

      form.reset();
      clearAllErrors();
      showStatus("success", SUCCESS_MESSAGE);
      statusBox.focus();
    } catch {
      // Entered data is intentionally kept so the person can simply retry.
      showStatus("error", ERROR_MESSAGE);
      statusBox.focus();
    } finally {
      setSubmitting(false);
    }
  });
}

if (typeof document !== "undefined") {
  initApplicationForm();
}
