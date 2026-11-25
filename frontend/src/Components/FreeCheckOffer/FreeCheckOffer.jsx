import React from "react";
import { useTranslation } from "react-i18next";
import { HiOutlineLightningBolt } from "react-icons/hi";

import { PromoBanner } from "../PromoBanner";
import { useOpenSiteCheck } from "../SiteCheck";
import { SplitButton } from "../SplitButton";

// Free site audit banner. The button opens the shared "Order a site audit"
// dialog (Components/SiteCheck), the same one the hero button opens.
const FreeCheckOffer = () => {
  const { t } = useTranslation();
  const openSiteCheck = useOpenSiteCheck();

  return (
    <PromoBanner
      titleId="free-check-title"
      Icon={HiOutlineLightningBolt}
      eyebrow={t("free_check.banner_eyebrow", "Free site audit")}
      lead={t("free_check.banner_lead", "Is your site")}
      accent={t("free_check.banner_accent", "holding your business back?")}
      text={t(
        "free_check.banner_text",
        "Send me the link and in 15 minutes I'll check speed, mobile layout and SEO basics, then tell you exactly what to fix first.",
      )}
      action={
        <SplitButton aria-haspopup="dialog" onClick={openSiteCheck} className="shrink-0">
          {t("free_check.cta", "Get a free audit")}
        </SplitButton>
      }
    />
  );
};

export default FreeCheckOffer;
