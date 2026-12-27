import React, { useState, useEffect } from "react";
import { HiEye } from "react-icons/hi";
import { FaGithub } from "react-icons/fa";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { withAppWrap, withMotionWrap } from "../../HOC";
import { useTranslation } from "react-i18next";
import { localize } from "../../Utils/localize";

import { client } from "../../Api/sanity";
import { Picture } from "../../Components/Picture";
import { AnimatedTabs } from "../../Components/AnimatedTabs";
import { SectionTitle } from "../../Components/SectionTitle";
import { RoundIconButton } from "../../Components/RoundIconButton";
import { FreeCheckOffer } from "../../Components/FreeCheckOffer";
import "./Work.scss";

// Put on the section <h2> and used by withAppWrap (bottom of this file) as the
// section's aria-labelledby target.
const HEADING_ID = "work-heading";

// Tailwind migration (step 5) - see Work.scss's own header comment for what's
// left in that file and why (the two focus-ring marker classes - filter
// chips + hover-overlay links - and the `.work-container .app__wrapper`
// padding-top override, which targets an element rendered by the shared
// withAppWrap HOC, not by this component; same exception category as
// Header.scss's `#home`/`.home-container` rules). Everything else that used
// to live in Work.scss is now inline Tailwind utility classes below.
//
// This component renders no Material-UI elements (no @material-ui/core
// import here) - the filter "chips" are plain divs with role="button", not
// MUI <Chip>/<Tabs>. The MUI/Tailwind cascade-interaction caution that
// applies elsewhere in this app doesn't apply to this file.

// Filter-chip visual markup (the old `getFilterChipClasses` helper +
// inline row below) now lives in Components/AnimatedTabs - a presentation
// layer over this component's own real `activeFilter` state (see
// AnimatedTabs.jsx's own header comment for the full adaptation notes: the
// sliding "bubble" highlight, the mix-blend-difference-vs-explicit-colors
// decision, the shared radius/accent tokens). This component still owns
// every bit of REAL behavior - `activeFilter` state, `onClickHandler`'s
// actual grid filtering - AnimatedTabs is handed that state and a change
// handler as controlled props (`activeTab`/`onChange`), it doesn't
// duplicate or replace any of it.

// Mobile redistribution (see Components/Circles/Circles.jsx's own
// CIRCLE_CLASS_MAP header comment): Work is the first (primary) app-order
// consumer of `circle-position-7`/`-8`, so those two keep the bare tokens.
// `circle-position-3`/`-4`/`-1`/`-6` are all shared with an earlier section
// (Header/About), so those four use their forked `-work` mobile variants -
// same desktop values, `max-lg:` overrides tuned to Work's own 6-circle,
// much-shorter (~833px-tall) mobile box instead of whichever other section's
// shape a shared override would otherwise have been tuned against.
const classNames = [
  ["circle-2", "circle-position-3-work", "circle-type-1"],
  ["circle-2", "circle-position-4-work", "circle-type-3"],
  ["circle-3", "circle-position-7", "circle-type-2"],
  ["circle-3", "circle-position-8", "circle-type-4"],
  ["circle-4", "circle-position-1-work", "circle-type-5"],
  ["circle-5", "circle-position-6-work", "circle-type-5"],
];

// The card grid is the About section's (FlipCards): one column, two from sm
// (576px), four from xl (1200px), 16px gap, full width of the section - so a
// Work card is exactly as wide as an About card at every viewport.
// `items-stretch` is explicit: a grid item with an `aspect-ratio` is not
// stretched by the default `normal` alignment, so without it a card with long
// text would grow alone and its row neighbours would stay shorter.
const WORK_GRID_CLASSES =
  "grid w-full grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4";

// Card shape: the About (FlipCards) card's ratio at the same viewport,
// 12.5% taller (width/height = About ratio / 1.125, the middle of the
// requested 10-15% band). About is 3:2 below sm, 2.5:3 from sm, 2.5:2 from lg
// and 2:2.5 from xl, so Work is 4:3, 20:27, 10:9 and 32:45. The preview box
// takes whatever height the text below leaves (`flex-1`), never less than
// `min-h-40`; a long title/description makes `aspect-ratio` grow the card
// (its automatic min-height) instead of clipping or squashing the image.
const WORK_CARD_RATIO_CLASSES =
  "flex flex-col aspect-[4/3] sm:aspect-[20/27] lg:aspect-[10/9] xl:aspect-[32/45]";
const WORK_PREVIEW_BOX_CLASSES = "flex-1 min-h-40";

// Project previews are object-cover'd into a flexible box (the card height
// minus the text below, at least `min-h-40`), so their drawn width is the
// larger of the box width and box height x image aspect (the Sanity previews
// are 4:3). The box width is the grid column (1 / 2 / 4 columns, 16px gap,
// inside `.app__container`: 1440px cap, 16/20/24px side padding from 0/md/lg)
// minus the card's 2 x 16px padding. Widest drawn preview per range, measured
// at the top of each range (no scrollbar): <576 100vw - 64px (511px at 575);
// 576-767 327x314 box -> 419px; 768-991 436x460 -> 613px; 992-1199 536x339 ->
// 536px (the box is wider than tall); 1200-1399 294x287 -> 382px; 1400-1999
// 304x301 -> 402px; 2000+ 304x281 -> 375px.
const PREVIEW_WIDTHS = [400, 800, 1200];
const PREVIEW_SIZES =
  "(min-width: 125rem) 375px, (min-width: 87.5rem) 402px, (min-width: 75rem) 382px, (min-width: 62rem) 536px, (min-width: 48rem) 613px, (min-width: 36rem) 419px, calc(100vw - 64px)";

// Loading placeholders: exactly one row of card-sized boxes - a box only
// shows once the grid has a column for it (1 below sm, 2 from sm, 4 from xl) -
// in the very same grid as the cards, so the section is already (at least)
// its loaded height while Sanity answers instead of growing by a row of cards
// and pushing the page down. The card has a real card's ratio classes and a
// flexible preview box; the body has the measured height of a real card's
// title, description line and tag pill (139px, 134px below sm, 160px from
// xxxl).
const PLACEHOLDER_CARD_VISIBILITY = [
  "",
  "hidden sm:block",
  "hidden xl:block",
  "hidden xl:block",
];

const WorkCardPlaceholders = () => (
  <div
    data-testid="work-placeholders"
    aria-hidden="true"
    className={WORK_GRID_CLASSES}
  >
    {PLACEHOLDER_CARD_VISIBILITY.map((visibility, index) => (
      <div
        key={index}
        className={`${WORK_CARD_RATIO_CLASSES} rounded-xl bg-white/60 motion-safe:animate-pulse ${visibility}`}
      >
        <div className={`${WORK_PREVIEW_BOX_CLASSES} p-4`}>
          <div className="h-full w-full rounded-md bg-white/70" />
        </div>
        <div className="h-[139px] shrink-0 p-5 max-sm:h-[134px] xxxl:h-[160px] xxxl:p-6">
          <div className="h-5 w-2/3 rounded-md bg-white/70 mb-3" />
          <div className="h-3 w-full rounded-md bg-white/70 mb-2" />
          <div className="h-3 w-5/6 rounded-md bg-white/70" />
          <div className="h-5 w-20 rounded-full bg-white/70 mt-3" />
        </div>
      </div>
    ))}
  </div>
);

// Filter values: Sanity `tags` strings (plus 'All') that onClickHandler
// matches on, so they stay untranslated - only the chip labels are.
const FILTERS = ["React JS", "Node.js", "E-commerce", "JavaScript", "All"];

const Work = () => {
  const { t, i18n } = useTranslation();
  const shouldReduceMotion = useReducedMotion();
  const [activeFilter, setActiveFilter] = useState("All");
  const [works, setWorks] = useState([]);
  const [filterWork, setFilterWork] = useState([]);
  const [error, setError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  // Polite screen-reader message for the filtered result count. Stays empty
  // until a filter is chosen, so nothing is announced on first render.
  const [resultAnnouncement, setResultAnnouncement] = useState("");

  // AnimatedTabs shows each tab string as-is, so it gets the translated
  // labels and a clicked label is mapped back to its filter value.
  const filterLabels = {
    All: t("work.filter_all", "All"),
    "E-commerce": t("work.filter_ecommerce", "E-commerce"),
  };
  const getFilterLabel = (filter) => filterLabels[filter] ?? filter;
  const getFilterByLabel = (label) =>
    FILTERS.find((filter) => getFilterLabel(filter) === label);

  const onClickHandler = (category) => {
    setActiveFilter(category);

    const nextWorks =
      category === "All"
        ? works
        : works.filter((work) => work.tags.includes(category));
    setFilterWork(nextWorks);
    setResultAnnouncement(
      t("a11y.works_shown", "Showing {{count}} projects", {
        count: nextWorks.length,
      }),
    );
  };

  useEffect(() => {
    const query = '*[_type == "works"] | order(_createdAt asc)';

    client
      .fetch(query)
      .then((data) => {
        setWorks(data);
        setFilterWork(data);
      })
      .catch(() => {
        setError(true);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  return (
    <>
      <SectionTitle id={HEADING_ID} lead={t("my")} accent={t("works")} />
      <AnimatedTabs
        tabs={FILTERS.map(getFilterLabel)}
        activeTab={getFilterLabel(activeFilter)}
        onChange={(label) => onClickHandler(getFilterByLabel(label))}
        className="mt-[calc(var(--title-gap)-0.5rem)] mb-[calc(var(--title-gap)-0.5rem)]"
      />
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {resultAnnouncement}
      </div>
      {/* The cards are direct children of the grid (no per-item wrapper):
                AnimatePresence needs them as its direct children to run each
                card's own enter/exit (keyed on the Sanity `_id`, see the F6 fix)
                while a filter click re-flows the rest. */}
      {isLoading && (
        <>
          <div role="status" className="sr-only">
            {t("a11y.loading_works", "Loading projects")}
          </div>
          <WorkCardPlaceholders />
        </>
      )}
      {error ? (
        // Reuses Footer.jsx's established error-message convention
        // (bg-white + text-danger + font-bold text-lg chip, verified
        // there against index.css's --color-danger token) rather than
        // inventing a new error style - see this component's own
        // fetch .catch() above. Filter chips above stay rendered
        // (static UI, not dependent on the failed fetch); only the
        // data-dependent card grid is swapped out.
        <p
          role="alert"
          className="inline-block bg-white text-danger font-bold text-lg leading-tight rounded-md px-3 py-2 mt-8"
        >
          {t(
            "work.load_error",
            "Something went wrong loading these projects. Please try again later.",
          )}
        </p>
      ) : (
        <div data-testid="work-grid" className={WORK_GRID_CLASSES}>
          <AnimatePresence>
            {filterWork.map((work) => {
              return (
                // Card shell restyled (Round 6 - reference-card visual pass) to match
                // an externally-supplied reference card's look (rounded-xl,
                // border-0/overflow-hidden, a constant soft shadow + hover lift,
                // bottom-row tag pill) while keeping this app's own tokens/colors
                // (shadow-overlay in place of the reference's raw `shadow-2xl/10` -
                // this Tailwind version is 3.4.19, which doesn't support opacity
                // modifiers on non-color shadow utilities; secondary-dark/
                // secondary-light green accents in place of the reference's
                // blue/rainbow-tag treatment, to stay on this site's established
                // single-accent-color system) and this component's own mechanisms
                // untouched (motion props, urlFor null-guard, hover-reveal overlay).
                // The fixed `w-[270px]`/`m-8` sizing is dropped: the grid's own
                // `gap-4` provides the gutter, so the card sizes to `w-full` of
                // its grid cell (a margin alongside `w-full` would push it wider
                // than its column).
                <motion.div
                  className={`group rounded-xl border-0 overflow-clip bg-white text-black cursor-pointer shadow-overlay transition-[translate] duration-base ease-standard hover:translate-y-lift-md w-full ${WORK_CARD_RATIO_CLASSES}`}
                  key={work._id}
                  initial={{
                    opacity: shouldReduceMotion ? 1 : 0,
                    y: shouldReduceMotion ? 0 : 16,
                  }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{
                    opacity: shouldReduceMotion ? 1 : 0,
                    y: shouldReduceMotion ? 0 : -16,
                  }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.3,
                    ease: "easeInOut",
                  }}
                >
                  {/* Reference's `relative overflow-hidden p-4` image wrapper - the
                                p-4 breathing room also means the image's own
                                group-hover:scale-105 zoom grows into the padding rather than
                                getting hard-clipped at the image's own rounded corners. The
                                inner div below (unchanged bounds/positioning) is still exactly
                                what the hover-reveal overlay is absolutely positioned against,
                                so the eye/github overlay keeps covering only the image, not
                                this new padding. */}
                  <div
                    className={`relative flex flex-col overflow-hidden p-4 ${WORK_PREVIEW_BOX_CLASSES}`}
                  >
                    <div className="app__flex w-full flex-1 relative">
                      {/* alt = the project title (also the visible <h3> right below);
                        Picture renders nothing when the work has no image. */}
                      <Picture
                        image={work.image}
                        alt={work.title}
                        widths={PREVIEW_WIDTHS}
                        sizes={PREVIEW_SIZES}
                        loading="lazy"
                        className="w-full h-full rounded-md object-cover transition-transform duration-base ease-standard group-hover:scale-105"
                      />
                      {/* Below lg (phones/tablets) there's no reliable hover, so the
                                        links are always shown - centred on the thumbnail like at lg+,
                                        on a transparent layer rather than the full dark overlay, so the preview stays visible.
                                        The hover fade is CSS (`hover:`) rather than framer-motion's
                                        whileHover: framer left an inline `opacity: 0` behind on
                                        pointer-leave, which beat both max-lg:opacity-100 and
                                        group-focus-within:opacity-100. */}
                      <div
                        className={`app__flex absolute inset-0 w-full h-full bg-black-500 rounded-md opacity-0 ${work.projectLink ? "hover:opacity-100" : ""} group-focus-within:opacity-100 max-lg:opacity-100 max-lg:bg-transparent transition duration-base ease-standard group-hover:scale-105`}
                      >
                        {work.projectLink && (
                          <RoundIconButton
                            as={motion.a}
                            size="lg"
                            href={work.projectLink}
                            target="_blank"
                            rel="noreferrer"
                            className="app__work-hover-link m-4"
                            label={t(
                              "a11y.work_live_demo",
                              "{{title}} – live demo (opens in a new tab)",
                              { title: localize(work, "title", i18n.language) },
                            )}
                            whileInView={{ scale: [0, 1] }}
                            viewport={{ once: true }}
                            whileHover={{ scale: [1, 0.9] }}
                            transition={{ duration: 0.25 }}
                          >
                            <HiEye aria-hidden="true" />
                          </RoundIconButton>
                        )}
                        <RoundIconButton
                          as={motion.a}
                          size="lg"
                          href={work.codeLink}
                          target="_blank"
                          rel="noreferrer"
                          className="app__work-hover-link m-4 hidden"
                          label={t(
                            "a11y.work_source_code",
                            "{{title}} – source code (opens in a new tab)",
                            { title: localize(work, "title", i18n.language) },
                          )}
                          whileInView={{ scale: [0, 1] }}
                          viewport={{ once: true }}
                          whileHover={{ scale: [1, 0.9] }}
                          transition={{ duration: 0.25 }}
                        >
                          <FaGithub aria-hidden="true" />
                        </RoundIconButton>
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 p-5 xxxl:p-6">
                    <h3 className="text-lg font-bold text-black text-left xxxl:text-xl max-sm:text-base leading-body mb-2 transition-colors duration-base ease-standard group-hover:text-secondary-dark">
                      {localize(work, "title", i18n.language)}
                    </h3>
                    <p className="p-text">
                      {localize(work, "description", i18n.language)}
                    </p>
                    <div className="mt-3 flex items-center text-sm">
                      <span className="bg-secondary-light text-secondary-dark px-2 py-1 rounded-full">
                        {work.tags[0]}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
      {/* The free audit offer closes the Portfolio section (part of it, not a
          block between sections). --section-pad above it: a clear step from
          the cards, smaller than the 2x --section-pad gap between sections. */}
      <div className="mt-(--section-pad) w-full">
        <FreeCheckOffer />
      </div>
    </>
  );
};

// 'flex-1 w-full flex-col' replaces Work.scss's `.app__works` (Tailwind
// migration step 5) - same convention as About.jsx/Skills.jsx: withMotionWrap
// concatenates this string with its own hardcoded 'app__flex' onto the same
// motion.div, so the two class-sets combine exactly as `.app__works.app__flex`
// did before.
export default withAppWrap(
  withMotionWrap(Work, "flex-1 w-full flex-col"),
  "work",
  "work-container",
  classNames,
  HEADING_ID,
);
