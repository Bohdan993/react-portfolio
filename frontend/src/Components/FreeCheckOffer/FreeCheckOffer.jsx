import React from "react";
import { useTranslation } from "react-i18next";
import { HiOutlineCalendar } from "react-icons/hi";

import { RollText } from "../RollText";
import { useOpenSiteCheck } from "../SiteCheck";

// "Free 15-minute site check" banner between sections. "Book it" opens the
// shared "Order a site audit" dialog (Components/SiteCheck), the same one the
// hero button opens.

const TITLE_ID = "free-check-title";

const FOCUS_RING =
  "focus-visible:outline-(length:--focus-ring-width) focus-visible:outline-focus-ring focus-visible:outline-offset-(--focus-ring-offset)";

const FreeCheckOffer = () => {
  const { t } = useTranslation();
  const openSiteCheck = useOpenSiteCheck();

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
          onClick={openSiteCheck}
          className={`btn-roll inline-flex shrink-0 items-center justify-center gap-2 bg-black px-6 py-3.5 text-base font-bold text-white cursor-pointer transition-shadow duration-base ease-standard hover:shadow-hover active:translate-y-px ${FOCUS_RING}`}
        >
          <HiOutlineCalendar className="relative z-2 h-5 w-5" aria-hidden="true" />
          <RollText>{t("free_check.cta", "Book it")}</RollText>
        </button>
      </aside>
    </div>
  );
};

export default FreeCheckOffer;
