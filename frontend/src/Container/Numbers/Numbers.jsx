import React, { useState, useEffect } from "react";
import { withAppWrap, withMotionWrap } from "../../HOC";
import { useTranslation } from "react-i18next";
import { HiArrowRight } from "react-icons/hi";

import { client } from "../../Api/sanity";
import { localize } from "../../Utils/localize";
import { RollText } from "../../Components/RollText";
import { SectionTitle } from "../../Components/SectionTitle";
import CountUp from "./CountUp";

// Put on the section <h2> and used by withAppWrap (bottom of this file) as the
// section's aria-labelledby target.
const HEADING_ID = "numbers-heading";

// The stats (value, suffix, label, description) are `numbers` documents,
// editable in Sanity Studio; only the section chrome (eyebrow, heading, call
// to action, loading and error text) comes from the locale files.
// `order` is set per card in Studio; _createdAt keeps unnumbered cards stable.
const NUMBERS_QUERY = '*[_type == "numbers"] | order(order asc, _createdAt asc)';

// Shared by the loaded list and the loading placeholders, so each placeholder
// lands exactly where a card will.
const STATS_GRID_CLASSES =
  "m-0 grid w-full list-none auto-rows-fr grid-cols-1 gap-4 p-0 sm:grid-cols-2 md:gap-6";

// Loading placeholders: one box per card, as tall as a typical loaded card, so
// the section is already its loaded height while Sanity answers instead of
// growing and pushing the page down. Four = the current number of `numbers`
// documents.
const PLACEHOLDER_CARD_COUNT = 4;

const StatPlaceholders = () => (
  <div
    data-testid="numbers-placeholders"
    aria-hidden="true"
    className={STATS_GRID_CLASSES}
  >
    {Array.from({ length: PLACEHOLDER_CARD_COUNT }, (_, index) => (
      <div
        key={index}
        data-testid="numbers-placeholder-card"
        className="min-h-58 rounded-xl xxxl:min-h-78 bg-white/60 motion-safe:animate-pulse"
      />
    ))}
  </div>
);

// Each card starts this much after the previous one: 0.3s across the four.
const COUNT_STAGGER_S = 0.1;

// No decorative circles: the two neighbouring sections already carry them.
const classNames = [];

const Numbers = () => {
  const { t, i18n } = useTranslation();
  const [{ stats, loading, error }, setState] = useState({
    stats: [],
    loading: true,
    error: false,
  });

  useEffect(() => {
    client
      .fetch(NUMBERS_QUERY)
      .then((docs) => setState({ stats: docs, loading: false, error: false }))
      .catch((fetchError) =>
        setState({ stats: [], loading: false, error: fetchError }),
      );
  }, []);

  return (
    <div className="flex w-full flex-col items-stretch justify-between gap-10 lg:flex-row lg:items-center xl:gap-16">
      {/* LEFT: eyebrow + heading + call to action, left-aligned. */}
      <div className="flex w-full flex-col items-start gap-8 lg:max-w-115 xxxl:max-w-160">
        <div className="text-left">
          <SectionTitle
            id={HEADING_ID}
            eyebrow={t("numbers.eyebrow", "In numbers")}
            lead={t("numbers.heading", "The numbers behind")}
            accent={t("numbers.heading_highlight", "my work")}
            align="left"
          />
        </div>
        {/* Same split CTA as the hero's (Header.jsx): label + arrow segments,
            rolling-label hover, no lift. Points at the contact section. */}
        <a
          className="button--split btn-roll inline-flex justify-center text-center cursor-pointer no-underline font-bold transition-shadow duration-base ease-standard hover:shadow-hover active:translate-y-px"
          href="#footer"
        >
          <span className="inline-flex items-center justify-center text-base py-[0.9rem] px-7 bg-secondary text-text-on-accent rounded-tl-md rounded-bl-md">
            <RollText>{t("header.cta", "Let's talk")}</RollText>
          </span>
          <span
            className="btn-roll__icon inline-flex items-center justify-center text-base py-[0.9rem] px-4 bg-secondary-dark text-white rounded-tr-md rounded-br-md [&>svg]:w-[1em] [&>svg]:h-[1em]"
            aria-hidden="true"
          >
            <HiArrowRight />
          </span>
        </a>
      </div>

      {/* RIGHT: 2x2 stat cards; one column on the narrowest phones. Every row
          gets the height of the tallest card (auto-rows-fr), so all four cards
          are the same height. */}
      {loading && (
        <>
          <div role="status" className="sr-only">
            {t("numbers.loading", "Loading")}
          </div>
          <StatPlaceholders />
        </>
      )}
      {error && (
        <div role="alert" className="w-full">
          {t("numbers.error", "Something went wrong")}
        </div>
      )}
      {!loading && !error && stats.length > 0 && (
        <ul className={STATS_GRID_CLASSES}>
          {stats.map((stat, index) => (
            <li
              key={stat._id}
              className="flex flex-col gap-2 rounded-xl bg-white p-6 text-left shadow-overlay xxxl:p-8"
            >
              <p className="text-5xl font-bold leading-tight tracking-title text-secondary-dark xxxl:text-6xl">
                <CountUp
                  target={stat.value}
                  suffix={stat.suffix}
                  delay={index * COUNT_STAGGER_S}
                />
              </p>
              <p className="text-lg font-semibold text-black xxxl:text-xl">
                {localize(stat, "label", i18n.language)}
              </p>
              <p className="text-base leading-body text-gray xxxl:text-lg">
                {localize(stat, "description", i18n.language)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

// Same wrapping as About/Work: withMotionWrap adds the scroll reveal and its
// 'app__flex'; withAppWrap adds the <section id="numbers"> landmark.
export default withAppWrap(
  withMotionWrap(Numbers, "flex-1 w-full flex-col"),
  "numbers",
  "numbers-container",
  classNames,
  HEADING_ID,
);
