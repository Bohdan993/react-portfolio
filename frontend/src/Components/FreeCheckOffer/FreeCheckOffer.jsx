import React, { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FaTelegramPlane, FaViber } from "react-icons/fa";
import { HiMail, HiOutlineCalendar, HiPhone, HiX } from "react-icons/hi";

import { CONTACT_CHANNELS } from "../../Constants/contacts";
import { RollText } from "../RollText";

// "Free 15-minute site check" banner + request dialog. The request goes to
// POST /api/contact as { kind: "audit", siteUrl, contact } and reaches the
// owner by Telegram / email / Sanity like a contact message (frontend/api).
//
// The dialog is a native <dialog> opened with showModal(): the browser traps
// focus inside it, closes it on Esc, makes the page behind it inert and
// returns focus to the "Book it" button on close.

// Same rules as frontend/api/contact.js validateAudit(), so the visitor gets a
// translated message before the request is sent.
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[\d\s().-]{7,20}$/;
const TELEGRAM_HANDLE_REGEX = /^@[A-Za-z0-9_]{5,32}$/;

const isValidSiteUrl = (raw) => {
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return url.hostname.includes(".");
  } catch {
    return false;
  }
};

const isReachableContact = (contact) =>
  EMAIL_REGEX.test(contact) || PHONE_REGEX.test(contact) || TELEGRAM_HANDLE_REGEX.test(contact);

// Returns { field, key, fallback } for the first problem, or null.
const findProblem = ({ siteUrl, contact }) => {
  if (!siteUrl || !contact) {
    return {
      field: siteUrl ? "contact" : "siteUrl",
      key: "free_check.error_required",
      fallback: "Please enter your site address and how to reach you.",
    };
  }
  if (!isValidSiteUrl(siteUrl)) {
    return { field: "siteUrl", key: "free_check.error_site", fallback: "Please enter a valid site address." };
  }
  if (!isReachableContact(contact)) {
    return {
      field: "contact",
      key: "free_check.error_contact",
      fallback: "Please enter a phone number, email or Telegram username.",
    };
  }
  return null;
};

const TITLE_ID = "free-check-title";
const DIALOG_TITLE_ID = "free-check-dialog-title";
const ERROR_ID = "free-check-error";
const EMPTY_FORM = { siteUrl: "", contact: "" };

const MESSENGERS = [
  { key: "telegram", label: "Telegram", Icon: FaTelegramPlane, isExternal: true },
  { key: "viber", label: "Viber", Icon: FaViber },
  { key: "phone", labelKey: "contact.phone_label", labelDefault: "Phone", Icon: HiPhone },
  { key: "email", labelKey: "contact.email_label", labelDefault: "Email", Icon: HiMail },
];

const FOCUS_RING =
  "focus-visible:outline-(length:--focus-ring-width) focus-visible:outline-focus-ring focus-visible:outline-offset-(--focus-ring-offset)";
const DARK_BUTTON = `btn-roll inline-flex items-center justify-center gap-2 bg-black text-white text-base font-bold cursor-pointer transition-shadow duration-base ease-standard hover:shadow-hover active:translate-y-px aria-disabled:opacity-60 aria-disabled:cursor-not-allowed ${FOCUS_RING}`;
const FIELD =
  "w-full rounded-md border border-lightGray bg-white px-4 py-3 text-base text-black outline-hidden transition-shadow placeholder:text-gray focus:border-focus-ring focus:ring-2 focus:ring-focus-ring aria-invalid:border-danger";

const FreeCheckOffer = () => {
  const { t } = useTranslation();
  const dialogRef = useRef(null);
  const siteInputRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState("idle"); // idle | sending | sent
  const [problem, setProblem] = useState(null);
  const [submitError, setSubmitError] = useState("");

  // Not `autoFocus`: React would focus the field on page load, while the
  // dialog is still closed. After a sent request the field isn't rendered.
  const openDialog = () => {
    dialogRef.current.showModal();
    siteInputRef.current?.focus();
  };
  const closeDialog = () => dialogRef.current.close();

  // Runs however the dialog closes (button, Esc, backdrop). After a sent
  // request the next opening starts with an empty form.
  const handleDialogClose = () => {
    setProblem(null);
    setSubmitError("");
    if (status === "sent") {
      setForm(EMPTY_FORM);
      setStatus("idle");
    }
  };

  // A click on the dialog element itself is a click on its backdrop: the
  // content wrapper below fills the whole dialog box.
  const handleDialogClick = (event) => {
    if (event.target === dialogRef.current) closeDialog();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (problem?.field === name) setProblem(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (status === "sending") return;

    const siteUrl = form.siteUrl.trim();
    const contact = form.contact.trim();
    const found = findProblem({ siteUrl, contact });
    setProblem(found);
    setSubmitError("");
    if (found) return;

    setStatus("sending");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "audit", siteUrl, contact }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error("not delivered");
      setStatus("sent");
    } catch {
      setStatus("idle");
      setSubmitError(t("free_check.error_generic", "Something went wrong. Please try again or message me directly."));
    }
  };

  const errorText = problem ? t(problem.key, problem.fallback) : submitError;
  const fieldErrorProps = (field) =>
    problem?.field === field ? { "aria-invalid": "true", "aria-describedby": ERROR_ID } : {};
  const isSending = status === "sending";

  return (
    <div className="w-full max-w-360 mx-auto px-4 md:px-5 lg:px-6">
      <aside
        aria-labelledby={TITLE_ID}
        className="flex items-center justify-between gap-6 rounded-xl bg-secondary px-8 py-7 max-md:flex-col max-md:items-start max-md:px-6 max-md:py-6"
      >
        <p id={TITLE_ID} className="max-w-3xl text-2xl font-bold leading-tight text-text-on-accent max-md:text-xl">
          {t("free_check.banner", "Free 15-minute site check: I'll tell you exactly what's slowing your site down.")}
        </p>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={openDialog}
          className={`${DARK_BUTTON} shrink-0 px-6 py-3.5`}
        >
          <HiOutlineCalendar className="relative z-2 h-5 w-5" aria-hidden="true" />
          <RollText>{t("free_check.cta", "Book it")}</RollText>
        </button>
      </aside>

      <dialog
        ref={dialogRef}
        aria-labelledby={DIALOG_TITLE_ID}
        onClose={handleDialogClose}
        onClick={handleDialogClick}
        className="m-auto w-[calc(100%-2rem)] max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl bg-white p-0 text-black shadow-xl backdrop:bg-black/50"
      >
        <div className="flex flex-col gap-5 p-8 max-sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id={DIALOG_TITLE_ID} className="text-3xl font-bold leading-tight max-sm:text-2xl">
              {t("free_check.dialog_title", "Get a free site check")}
            </h2>
            <button
              type="button"
              onClick={closeDialog}
              aria-label={t("free_check.close", "Close")}
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-lightGray cursor-pointer transition-colors hover:bg-primary ${FOCUS_RING}`}
            >
              <HiX className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {status === "sent" ? (
            <p role="status" className="text-lg leading-body">
              {t("free_check.success", "Thank you! I'll check your site and get back to you soon.")}
            </p>
          ) : (
            <>
              <p className="text-base leading-body text-gray">
                {t(
                  "free_check.dialog_intro",
                  "I'll check your site and send a short report: what to fix first and how long it will take.",
                )}
              </p>
              <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
                <label className="flex flex-col gap-2 font-bold">
                  {t("free_check.site_label", "Site URL")}
                  <input
                    ref={siteInputRef}
                    type="url"
                    inputMode="url"
                    name="siteUrl"
                    autoComplete="url"
                    placeholder="https://"
                    value={form.siteUrl}
                    onChange={handleChange}
                    aria-required="true"
                    className={`${FIELD} font-normal`}
                    {...fieldErrorProps("siteUrl")}
                  />
                </label>
                <label className="flex flex-col gap-2 font-bold">
                  {t("free_check.contact_label", "Phone, email or Telegram")}
                  <input
                    type="text"
                    name="contact"
                    value={form.contact}
                    onChange={handleChange}
                    aria-required="true"
                    className={`${FIELD} font-normal`}
                    {...fieldErrorProps("contact")}
                  />
                </label>
                <div aria-live="assertive" aria-atomic="true">
                  {errorText && (
                    <p id={ERROR_ID} className="font-bold text-danger">
                      {errorText}
                    </p>
                  )}
                </div>
                <button type="submit" aria-disabled={isSending} className={`${DARK_BUTTON} w-full px-6 py-3.5`}>
                  <RollText>
                    {isSending ? t("free_check.sending", "Sending...") : t("free_check.submit", "Send")}
                  </RollText>
                </button>
              </form>
            </>
          )}

          <div className="flex flex-col gap-3">
            <p className="text-sm text-gray">{t("free_check.messengers", "Faster in a messenger:")}</p>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {MESSENGERS.map(({ key, label, labelKey, labelDefault, Icon, isExternal }) => (
                <li key={key}>
                  <a
                    href={CONTACT_CHANNELS[key].href}
                    {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={`inline-flex items-center gap-2 rounded-full border border-lightGray px-4 py-2 text-sm font-bold text-black no-underline transition-colors hover:border-secondary-dark hover:text-secondary-dark ${FOCUS_RING}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {label ?? t(labelKey, labelDefault)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </dialog>
    </div>
  );
};

export default FreeCheckOffer;
