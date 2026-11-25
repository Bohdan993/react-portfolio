import React from "react";
import { useTranslation } from "react-i18next";
import { HiOutlineLightningBolt } from "react-icons/hi";

import { useOpenSiteCheck } from "../SiteCheck";
import { SplitButton } from "../SplitButton";

// Free site audit banner between sections, in the site's card style: light
// surface with a secondary-light border, the round icon badge the contact
// links use, eyebrow + heading with a green accent, and the split CTA. The
// button opens the shared "Order a site audit" dialog (Components/SiteCheck),
// the same one the hero button opens.

const TITLE_ID = "free-check-title";

const FreeCheckOffer = () => {
  const { t } = useTranslation();
  const openSiteCheck = useOpenSiteCheck();

  return (
    <div className="w-full max-w-360 mx-auto px-4 md:px-5 lg:px-6">
      <aside
        aria-labelledby={TITLE_ID}
        className="flex items-center gap-8 rounded-xl border border-secondary-light bg-white/80 px-10 py-8 shadow-[0_8px_24px_rgba(3,3,3,0.06)] max-lg:flex-col max-lg:items-start max-lg:gap-6 max-md:px-6 max-md:py-6"
      >
        <span
          className="flex h-[75px] w-[75px] shrink-0 items-center justify-center rounded-full bg-secondary-light max-md:hidden"
          aria-hidden="true"
        >
          <HiOutlineLightningBolt className="h-8 w-8 text-secondary-dark" />
        </span>
        <div className="min-w-0 flex-1 text-left">
          <p className="mb-2 text-sm font-bold uppercase tracking-title text-black">
            {t("free_check.banner_eyebrow", "Free site audit")}
          </p>
          <p id={TITLE_ID} className="text-3xl font-bold leading-tight tracking-title text-black max-md:text-2xl">
            {t("free_check.banner_lead", "Is your site")}{" "}
            <span className="text-secondary-dark">
              {t("free_check.banner_accent", "holding your business back?")}
            </span>
          </p>
          <p className="p-text mt-3 max-w-2xl">
            {t(
              "free_check.banner_text",
              "Send me the link and in 15 minutes I'll check speed, mobile layout and SEO basics, then tell you exactly what to fix first.",
            )}
          </p>
        </div>
        <SplitButton aria-haspopup="dialog" onClick={openSiteCheck} className="shrink-0">
          {t("free_check.cta", "Get a free audit")}
        </SplitButton>
      </aside>
    </div>
  );
};

export default FreeCheckOffer;
