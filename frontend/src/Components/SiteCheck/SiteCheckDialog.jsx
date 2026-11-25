import React, { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FaTelegramPlane, FaViber } from "react-icons/fa";
import { HiArrowRight, HiCheck, HiMail, HiPhone, HiX } from "react-icons/hi";

import { CONTACT_CHANNELS } from "../../Constants/contacts";
import { RollText } from "../RollText";
import RoundIconButton from "../RoundIconButton/RoundIconButton";
import { SectionTitle } from "../SectionTitle";

// "Order a site audit" request dialog, opened from the hero button and the
// free-check banner (see SiteCheckContext.jsx). The request goes to
// POST /api/contact as { kind: "audit", siteUrl, contact } and reaches the
// owner by Telegram / email / Sanity like a contact message (frontend/api).
//
// A native <dialog> opened with showModal(): the browser traps focus inside
// it, closes it on Esc, makes the page behind it inert and returns focus to
// the button that opened it. Styled like the rest of the site: page
// background, section-title heading, Footer-style fields, split CTA.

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

const TITLE_ID = "site-check-title";
const ERROR_ID = "site-check-error";
const SITE_FIELD_ID = "site-check-url";
const CONTACT_FIELD_ID = "site-check-contact";
const EMPTY_FORM = { siteUrl: "", contact: "" };

const BENEFITS = [
  { key: "free_check.benefit_speed", fallback: "Speed and Core Web Vitals" },
  { key: "free_check.benefit_mobile", fallback: "Mobile layout and usability" },
  { key: "free_check.benefit_seo", fallback: "Technical SEO and WordPress health" },
];

const MESSENGERS = [
  { key: "telegram", label: "Telegram", Icon: FaTelegramPlane, isExternal: true },
  { key: "viber", label: "Viber", Icon: FaViber },
  { key: "phone", labelKey: "contact.phone_label", labelDefault: "Phone", Icon: HiPhone },
  { key: "email", labelKey: "contact.email_label", labelDefault: "Email", Icon: HiMail },
];

const FOCUS_RING =
  "focus-visible:outline-(length:--focus-ring-width) focus-visible:outline-focus-ring focus-visible:outline-offset-(--focus-ring-offset)";
// The contact form's field look (Footer.jsx).
const FIELD =
  "p-text w-full p-[0.95rem] border rounded-md font-base text-black outline-hidden focus:border-focus-ring focus:ring-2 focus:ring-focus-ring transition-shadow border-secondary-dark bg-white/90 placeholder:text-gray aria-invalid:border-danger";

const SiteCheckDialog = forwardRef((_props, ref) => {
  const { t } = useTranslation();
  const dialogRef = useRef(null);
  const siteInputRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState("idle"); // idle | sending | sent
  const [problem, setProblem] = useState(null);
  const [submitError, setSubmitError] = useState("");

  // Not `autoFocus`: React would focus the field on page load, while the
  // dialog is still closed. After a sent request the field isn't rendered.
  useImperativeHandle(ref, () => ({
    open: () => {
      dialogRef.current.showModal();
      siteInputRef.current?.focus();
    },
  }));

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
    <dialog
      ref={dialogRef}
      aria-labelledby={TITLE_ID}
      onClose={handleDialogClose}
      onClick={handleDialogClick}
      className="m-auto w-[calc(100%-2rem)] max-w-xl max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl border border-secondary-light bg-primary p-0 text-black shadow-hover backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      <div className="flex flex-col gap-6 p-10 max-sm:gap-5 max-sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="text-left">
            <SectionTitle
              id={TITLE_ID}
              align="left"
              eyebrow={t("free_check.eyebrow", "Free · 15 minutes")}
              lead={t("free_check.title_lead", "Order your")}
              accent={t("free_check.title_accent", "Site Audit")}
            />
          </div>
          <RoundIconButton label={t("free_check.close", "Close")} onClick={closeDialog} className={FOCUS_RING}>
            <HiX aria-hidden="true" />
          </RoundIconButton>
        </div>

        {status === "sent" ? (
          <p role="status" className="text-lg leading-body text-black">
            {t("free_check.success", "Thank you! Your request is in. I'll review your site and send you the report soon.")}
          </p>
        ) : (
          <>
            <div className="flex flex-col gap-4">
              <p className="p-text">
                {t(
                  "free_check.dialog_intro",
                  "Send me your site and you'll get a short report: what to fix first and how long it will take. No obligation.",
                )}
              </p>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {BENEFITS.map(({ key, fallback }) => (
                  <li key={key} className="flex items-center gap-3 text-base font-medium text-black">
                    <span
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary-light text-secondary-dark"
                      aria-hidden="true"
                    >
                      <HiCheck className="h-4 w-4" />
                    </span>
                    {t(key, fallback)}
                  </li>
                ))}
              </ul>
            </div>

            <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label htmlFor={SITE_FIELD_ID} className="text-base font-bold text-black">
                  {t("free_check.site_label", "Your site")}
                </label>
                <input
                  ref={siteInputRef}
                  id={SITE_FIELD_ID}
                  type="url"
                  inputMode="url"
                  name="siteUrl"
                  autoComplete="url"
                  placeholder={t("free_check.site_placeholder", "yoursite.com")}
                  value={form.siteUrl}
                  onChange={handleChange}
                  aria-required="true"
                  className={FIELD}
                  {...fieldErrorProps("siteUrl")}
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor={CONTACT_FIELD_ID} className="text-base font-bold text-black">
                  {t("free_check.contact_label", "How can I reach you?")}
                </label>
                <input
                  id={CONTACT_FIELD_ID}
                  type="text"
                  name="contact"
                  placeholder={t("free_check.contact_placeholder", "Phone, email or @telegram")}
                  value={form.contact}
                  onChange={handleChange}
                  aria-required="true"
                  className={FIELD}
                  {...fieldErrorProps("contact")}
                />
              </div>
              <div aria-live="assertive" aria-atomic="true">
                {errorText && (
                  <p id={ERROR_ID} className="text-base font-bold text-danger">
                    {errorText}
                  </p>
                )}
              </div>
              {/* The site's split CTA (Header/Footer), full width. */}
              <button
                type="submit"
                aria-disabled={isSending}
                className={`btn-roll flex w-full cursor-pointer font-bold transition-shadow duration-base ease-standard hover:shadow-hover active:translate-y-px aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:shadow-none ${FOCUS_RING}`}
              >
                <span className="inline-flex flex-1 items-center justify-center rounded-l-md bg-secondary px-7 py-[0.9rem] text-base text-text-on-accent">
                  <RollText>
                    {isSending ? t("free_check.sending", "Sending...") : t("free_check.submit", "Get My Free Audit")}
                  </RollText>
                </span>
                <span
                  className="btn-roll__icon inline-flex items-center justify-center rounded-r-md bg-secondary-dark px-4 py-[0.9rem] text-base text-white [&>svg]:h-[1em] [&>svg]:w-[1em]"
                  aria-hidden="true"
                >
                  <HiArrowRight />
                </span>
              </button>
            </form>
          </>
        )}

        <div className="flex flex-col gap-3 border-t border-secondary-light pt-5">
          <p className="text-sm text-gray">
            {t("free_check.messengers", "Prefer to chat? Message me directly:")}
          </p>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {MESSENGERS.map(({ key, label, labelKey, labelDefault, Icon, isExternal }) => (
              <li key={key}>
                <a
                  href={CONTACT_CHANNELS[key].href}
                  {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className={`group inline-flex items-center gap-2 rounded-full border border-secondary-light bg-white/90 py-1 pl-1 pr-4 text-sm font-bold text-black no-underline transition-colors duration-base ease-standard hover:border-secondary-dark hover:text-secondary-dark ${FOCUS_RING}`}
                >
                  <span
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-secondary-light text-secondary-dark transition-colors duration-base ease-standard group-hover:bg-accent-200"
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  {label ?? t(labelKey, labelDefault)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </dialog>
  );
});

export default SiteCheckDialog;
