/* Influx Lighters — signup form
   ------------------------------------------------------------------
   CONFIG
   FORM_ENDPOINT: URL that accepts the signup.
     - If NON-EMPTY: the form POSTs JSON  { email, source, ts, userAgent }  to it
       (text/plain, no-cors, for Apps Script). Network failures show an inline
       error and re-enable the form so the visitor can retry.
     - If EMPTY (default): DEMO MODE. Submissions are stored in
       localStorage under the key "influx_signups" (array of
       { email, source, ts }). Nothing leaves the browser.
   ------------------------------------------------------------------ */
// LIVE: Google Apps Script web app (appends a row to the "Influx Lighters – Email Signups" sheet).
// Set to "" to go back to localStorage demo mode.
const FORM_ENDPOINT = "https://script.google.com/macros/s/AKfycbythCIz8Nts3vZ2-lscGnaeQV9etGYkPG7bjPNa7i3uTA0YGs6y_5-3FiZAokOs8m4sSA/exec";

(function () {
  "use strict";

  const STORAGE_KEY = "influx_signups";
  const SOURCE = "influxlighters.com";
  // Pragmatic email check: one @, no spaces, a dot in the domain.
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const form = document.getElementById("signup-form");
  if (!form) return;

  const input = document.getElementById("email");
  const button = document.getElementById("submit-btn");
  const message = document.getElementById("form-message");
  const honeypot = document.getElementById("website");
  const success = document.getElementById("success");

  let submitting = false;

  function setError(text) {
    message.textContent = text;
    message.classList.add("is-error");
    input.setAttribute("aria-invalid", "true");
  }

  function clearError() {
    message.textContent = "";
    message.classList.remove("is-error");
    input.removeAttribute("aria-invalid");
  }

  function setBusy(busy) {
    submitting = busy;
    button.disabled = busy;
    input.readOnly = busy;
    button.textContent = busy ? "Sending…" : "Notify me";
    form.setAttribute("aria-busy", busy ? "true" : "false");
  }

  function normalize(value) {
    return String(value || "").trim().toLowerCase();
  }

  function showSuccess() {
    form.hidden = true;
    success.hidden = false;
    // Move focus so screen readers announce the new state.
    try { success.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }

  function readLocal() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveLocal(entry) {
    const list = readLocal();
    const exists = list.some((item) => item && item.email === entry.email);
    if (!exists) {
      list.push(entry);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }
    return !exists;
  }

  async function postRemote(entry) {
    // Apps Script web apps do not answer CORS preflight, so send a "simple" request:
    // Content-Type text/plain with a JSON string body, mode no-cors. The response is
    // opaque, so a completed send is treated as success; only network errors/timeouts fail.
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 12000) : null;
    try {
      await fetch(FORM_ENDPOINT, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(entry),
        signal: controller ? controller.signal : undefined,
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  input.addEventListener("input", function () {
    if (message.classList.contains("is-error")) clearError();
  });

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (submitting) return;

    // Honeypot: bots fill hidden fields. Pretend it worked, store nothing.
    if (honeypot && honeypot.value) {
      showSuccess();
      return;
    }

    const email = normalize(input.value);
    if (!email) {
      setError("Please enter your email address.");
      input.focus();
      return;
    }
    if (!EMAIL_RE.test(email)) {
      setError("That email doesn't look right. Please check it and try again.");
      input.focus();
      return;
    }

    clearError();
    input.value = email;
    setBusy(true);

    const entry = { email: email, source: SOURCE, ts: new Date().toISOString(), userAgent: (navigator.userAgent || "").slice(0, 300) };

    try {
      if (FORM_ENDPOINT) {
        await postRemote(entry);
      } else {
        saveLocal(entry);
      }
      showSuccess();
    } catch (err) {
      setBusy(false);
      setError("Something went wrong on our end. Please try again in a moment.");
    }
  });
})();
