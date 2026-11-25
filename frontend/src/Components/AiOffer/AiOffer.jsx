import React from "react";
import { useTranslation } from "react-i18next";
import { HiOutlineSparkles } from "react-icons/hi";

import { PromoBanner } from "../PromoBanner";
import { SplitButton } from "../SplitButton";

// "AI for the site you already have" banner. The button jumps to the contact
// section, like the hero's "Let's talk".
const AiOffer = () => {
  const { t } = useTranslation();

  return (
    <PromoBanner
      titleId="ai-offer-title"
      Icon={HiOutlineSparkles}
      eyebrow={t("ai_offer.eyebrow", "AI for your site")}
      lead={t("ai_offer.lead", "Already on WordPress?")}
      accent={t("ai_offer.accent", "Add AI, no rebuild.")}
      text={t(
        "ai_offer.text",
        "I'll connect AI tools to the site you already have: an assistant that answers your customers, smarter search, help with product and page content. Your design and data stay as they are.",
      )}
      action={
        <SplitButton as="a" href="#footer" className="shrink-0">
          {t("ai_offer.cta", "Ask how")}
        </SplitButton>
      }
    />
  );
};

export default AiOffer;
