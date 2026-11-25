import React, { useState, useEffect, Fragment } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { localize } from "../../Utils/localize";
import withAppWrap from "../../HOC/withAppWrap";
import { CursorTooltip } from "../../Components/CursorTooltip";
import { ExperienceAccordion } from "../../Components/ExperienceAccordion";
import { SectionTitle } from "../../Components/SectionTitle";
import { client } from "../../Api/sanity";
import { Picture } from "../../Components/Picture";
import { EASE_EMPHASIS } from "../../Constants/motion";
import "./Skills.scss";

// Put on the section <h2> and used by withAppWrap (bottom of this file) as the
// section's aria-labelledby target.
const HEADING_ID = "skills-heading";

// The icon is drawn 45px wide (w-1/2 of the 90px circle), 75px from xxxl
// (2000px, 150px circle) and 35px below sm (576px, 70px circle).
const ICON_WIDTHS = [64, 128, 256];
const ICON_SIZES = "(min-width: 125rem) 75px, (min-width: 36rem) 45px, 35px";

// Tailwind migration (Round 5b) - see Skills.scss's own header comment for
// what's left in that file and why (only the accordion toggle button's
// focus-ring, reusing the shared _focus.scss mixin exactly like
// Header.scss's `.button--split`). Everything else that used to live in
// Skills.scss is now inline Tailwind utility classes below.

// Mobile redistribution (see Components/Circles/Circles.jsx's own
// CIRCLE_CLASS_MAP header comment): both `circle-position-4` and
// `circle-position-2` are shared with an earlier section (Header), so both
// entries here use their forked `-skills` mobile variants - same desktop
// values, `max-lg:` overrides tuned to Skills' own sparse (only 2
// circles, ~1064px-tall) mobile box, which previously left its entire top
// half empty on mobile.
const classNames = [
  ["circle-3", "circle-position-4-skills", "circle-type-4"],
  ["circle-2", "circle-position-2-skills", "circle-type-3"],
];

// Restrained-style cascade: each item fades + rises in on its own child
// variant, staggered by the parent. Per-item stagger step is capped so the
// total cascade never exceeds ~400ms even with many Sanity-driven items
// (e.g. 20 skills at a flat 0.05s step would take ~950ms end-to-end).
const REVEAL_STAGGER_STEP = 0.05;
const REVEAL_CASCADE_CAP = 0.4;

// `shouldReduceMotion` supplements the app-level MotionConfig
// reducedMotion="user" (see withMotionWrap.js) - collapses the stagger delay
// and per-item transition duration to 0, and the hidden state to the final
// values, so tiles are immediately visible under prefers-reduced-motion
// instead of still cascading in via opacity.
const getStaggerContainerVariants = (itemCount, shouldReduceMotion) => ({
  hidden: {},
  visible: {
    transition: {
      staggerChildren:
        shouldReduceMotion || itemCount <= 1
          ? 0
          : Math.min(REVEAL_STAGGER_STEP, REVEAL_CASCADE_CAP / (itemCount - 1)),
    },
  },
});

const getRevealItemVariants = (shouldReduceMotion) => ({
  hidden: shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
  // --ease-emphasis in index.css is the same curve as this array
  // (cubic-bezier(0.22, 1, 0.36, 1)).
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: shouldReduceMotion ? 0 : 0.4,
      ease: EASE_EMPHASIS,
    },
  },
});

// Round 5: Sanity's `description` field is free text, one achievement bullet
// per line, each prefixed "- " (see backend/schemas/workExperience.js data
// convention). Split on newlines, drop empty lines (trailing newlines /
// blank separators), and strip only a leading "- " if present - older
// documents (e.g. the pre-2026 single-paragraph entry) have no bullet
// prefix at all and should render as-is rather than losing their first two
// characters.
const parseDescriptionBullets = (description) => {
  if (!description) return [];

  return description
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => (line.startsWith("- ") ? line.slice(2) : line));
};

// Loading placeholders: skill circles (same circle size at every breakpoint,
// spaced by the grid's gap like the loaded tiles) and closed-accordion-height
// experience rows (same my-4 / mb-4 rhythm), so both columns are already about
// their loaded height while Sanity answers instead of growing and pushing the page down. The counts
// match the current `skills` / experience-role documents.
const SKILL_PLACEHOLDER_COUNT = 13;
const EXPERIENCE_PLACEHOLDER_COUNT = 3;
const PLACEHOLDER_SURFACE_CLASSES = "bg-white/60 motion-safe:animate-pulse";

const skillPlaceholders = Array.from(
  { length: SKILL_PLACEHOLDER_COUNT },
  (_, index) => (
    <div
      key={index}
      data-testid="skill-placeholder"
      aria-hidden="true"
    >
      <div
        className={`w-[90px] h-[90px] rounded-full ${PLACEHOLDER_SURFACE_CLASSES} xxxl:w-[150px] xxxl:h-[150px] max-sm:w-[70px] max-sm:h-[70px]`}
      />
    </div>
  ),
);

const experiencePlaceholders = Array.from(
  { length: EXPERIENCE_PLACEHOLDER_COUNT },
  (_, index) => (
    <div
      key={index}
      data-testid="experience-placeholder"
      aria-hidden="true"
      className="w-full my-4 last:mb-0"
    >
      <div
        className={`h-[98px] rounded-xl ${PLACEHOLDER_SURFACE_CLASSES}`}
      />
    </div>
  ),
);

const Skills = () => {
  const { t, i18n } = useTranslation();
  const [skills, setSkills] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [isSkillsLoading, setIsSkillsLoading] = useState(true);
  const [isExperiencesLoading, setIsExperiencesLoading] = useState(true);
  // Round 5 accordion: only one role's bullet panel is open at a time
  // (the more common accordion UX). Tracked by a composite
  // "{experience._id}-{work._key}" id rather than just work._key, since
  // _key is only guaranteed unique within a single experience's `works`
  // array, not globally across documents.
  const [openPanelId, setOpenPanelId] = useState(null);
  // One shared flag for "this section's data didn't load" rather than
  // tracking the two queries (skills/experiences) independently - both
  // feed the same section body below, so a partial failure would still
  // leave the two-column layout half-empty; simplest defensible approach
  // per this pass's own review.
  const [error, setError] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    // `order` is set per skill in Studio; _createdAt keeps unnumbered skills stable.
    const query = '*[_type == "skills"] | order(order asc, _createdAt asc)';
    // Fix (Round 5): with only 1 experience document this went
    // unnoticed, but Sanity's default order (by _id, effectively
    // creation-order/arbitrary) doesn't guarantee the most recent role
    // renders first. `year` is a free-text string (e.g. "2025 -
    // Present"), so a plain string-descending sort only produces the
    // correct chronological order because every value here starts with
    // an unpadded 4-digit year - verified directly against the live
    // production dataset: order(year desc) returns "2025 - Present" ->
    // "2020 - 2025" -> "2019 - current time" -> "2017 - 2020", i.e.
    // exact chronological descending order. If a future entry ever used
    // a differently-shaped year string (e.g. a 2-digit year, or no
    // leading year at all) this would need revisiting.
    const experienceQuery = '*[_type == "experiences"] | order(year desc)';

    client
      .fetch(query)
      .then((data) => {
        setSkills(data);
      })
      .catch(() => {
        setError(true);
      })
      .finally(() => {
        setIsSkillsLoading(false);
      });

    client
      .fetch(experienceQuery)
      .then((data) => {
        setExperiences(data);
      })
      .catch(() => {
        setError(true);
      })
      .finally(() => {
        setIsExperiencesLoading(false);
      });
  }, []);

  const toggleWorkPanel = (panelId) => {
    setOpenPanelId((current) => (current === panelId ? null : panelId));
  };
  return (
    <>
      <SectionTitle
        id={HEADING_ID}
        lead={t("skills_section.heading_lead", "Skills &")}
        accent={t("skills_section.heading_accent", "Experience")}
      />
      {!error && (isSkillsLoading || isExperiencesLoading) && (
        <div role="status" className="sr-only">
          {t("a11y.loading_skills", "Loading skills and experience")}
        </div>
      )}
      {error ? (
        // Reuses Footer.jsx's established error-message convention
        // (bg-white + text-danger + font-bold text-lg chip, verified there
        // against index.css's --color-danger token) rather than inventing a
        // new error style - see the fetch .catch() blocks above. Heading
        // above stays visible; only the two-column skills/experience body
        // is swapped out for this message.
        <p
          role="alert"
          className="inline-block bg-white text-danger font-bold text-lg leading-tight rounded-md px-3 py-2 mt-8"
        >
          {t(
            "skills_section.load_error",
            "Something went wrong loading skills and experience. Please try again later.",
          )}
        </p>
      ) : (
        <div className="flex flex-row w-full mt-[calc(var(--title-gap)-1rem)] max-lg:w-full max-lg:flex-col">
          <motion.div
            key={skills.length}
            className="flex-1 flex flex-wrap justify-start items-start self-start content-start gap-8 my-4 mr-20 xxxl:gap-x-16 max-lg:mr-0 max-lg:justify-center max-lg:items-center"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={getStaggerContainerVariants(
              skills?.length ?? 0,
              shouldReduceMotion,
            )}
          >
            {isSkillsLoading
              ? skillPlaceholders
              : skills?.map((skill) => {
                  return (
                    <motion.div
                      variants={getRevealItemVariants(shouldReduceMotion)}
                      className="app__flex flex-col text-center transition-shadow duration-base ease-standard"
                      key={skill._id}
                    >
                      {/* Round 6: the name used to render as an always-visible
                            <p> label below the circle - now surfaced only via a
                            cursor-following tooltip on hover (mouse) or on focus
                            (keyboard), see Components/CursorTooltip. CursorTooltip
                            clones its child and injects `aria-label`/`tabIndex`
                            itself, so the icon's accessible name doesn't disappear
                            for keyboard/screen-reader users just because the
                            always-visible text is gone - see that component's own
                            header comment for the full accessibility rationale
                            (why the floating box itself is aria-hidden instead of
                            wired as a WAI-ARIA "tooltip" pattern). */}
                      <CursorTooltip label={skill.name}>
                        {/* role="img": screen readers often ignore an aria-label
                                  on a role-less div, so give the focusable circle
                                  a role that its injected aria-label can name. */}
                        <div
                          role="img"
                          className="app__skills-icon-trigger app__flex w-[90px] h-[90px] rounded-full border border-lightGray bg-white shadow-md hover:shadow-hover xxxl:w-[150px] xxxl:h-[150px] max-sm:w-[70px] max-sm:h-[70px]"
                        >
                          {/* aria-hidden: the accessible name lives on this div's
                                    own aria-label (injected by CursorTooltip), so the
                                    image is hidden from assistive tech rather than
                                    exposing the same name twice. alt carries the same
                                    skill name only as a broken-image fallback.
                                    width/height match the default 45px render (w-1/2
                                    of the 90px circle). Drawn size is 45px, 75px from
                                    xxxl and 35px below sm; the 64/128/256 candidates
                                    give about 1.4x-3.4x of that, and Picture's `src`
                                    is the middle 128px (the old single size). */}
                          <Picture
                            image={skill.icon}
                            alt={skill.name}
                            widths={ICON_WIDTHS}
                            sizes={ICON_SIZES}
                            width={45}
                            height={45}
                            loading="lazy"
                            aria-hidden="true"
                            className="w-1/2 h-1/2"
                          />
                        </div>
                      </CursorTooltip>
                    </motion.div>
                  );
                })}
          </motion.div>
          <motion.div className="flex-1 flex justify-start items-start flex-col max-lg:mt-8">
            {isExperiencesLoading
              ? experiencePlaceholders
              : experiences?.map((experience) => {
                  return (
                    <motion.div
                      className="w-full flex flex-row justify-start items-start my-4 last:mb-0"
                      key={experience._id}
                    >
                      <motion.div
                        key={experience?.works?.length ?? 0}
                        // Round 5 fix: this className was a pre-existing typo
                        // ("slills" instead of "skills"), meaning every rule in
                        // Skills.scss scoped under the correctly-spelled
                        // `.app__skills-exp-works` (the nested .app__skills-exp-work
                        // flex/typography rules, and now this accordion's
                        // focus-visible ring) was silently never matching. Confirmed
                        // via a live focus-ring check that no custom style applied to
                        // the accordion header until this was corrected.
                        //
                        // Tailwind migration (Round 5b): this wrapper class carried
                        // zero of its own styling once the typo was fixed - only the
                        // *nested* .app__skills-exp-work-toggle focus-ring depended on
                        // it being spelled correctly. Now that the toggle button's
                        // focus-ring is scoped directly on its own
                        // `.app__skills-exp-work-toggle` class (Skills.scss), this
                        // wrapper no longer needs a className at all for CSS purposes
                        // - kept only as inline Tailwind utilities (flex-1/w-full).
                        className="flex-1 w-full"
                        initial="hidden"
                        whileInView="visible"
                        viewport={{ once: true, amount: 0.2 }}
                        variants={getStaggerContainerVariants(
                          experience?.works?.length ?? 0,
                          shouldReduceMotion,
                        )}
                      >
                        {experience?.works?.map((work) => {
                          // Composite id - see openPanelId comment above for why
                          // work._key alone isn't safe to use across documents.
                          const panelId = `skills-exp-panel-${experience._id}-${work._key}`;
                          const isOpen = openPanelId === panelId;
                          const bullets = parseDescriptionBullets(
                            localize(work, "description", i18n.language),
                          );

                          return (
                            <Fragment key={work._key}>
                              <motion.div
                                variants={getRevealItemVariants(
                                  shouldReduceMotion,
                                )}
                                className="flex flex-col justify-start items-stretch mb-4 last:mb-0 w-full"
                              >
                                <ExperienceAccordion
                                  experience={{
                                    ...experience,
                                    year: localize(experience, "year", i18n.language),
                                  }}
                                  work={{
                                    ...work,
                                    name: localize(work, "name", i18n.language),
                                    company: localize(work, "company", i18n.language),
                                  }}
                                  panelId={panelId}
                                  isOpen={isOpen}
                                  onToggle={() => toggleWorkPanel(panelId)}
                                  bullets={bullets}
                                  shouldReduceMotion={shouldReduceMotion}
                                />
                              </motion.div>
                            </Fragment>
                          );
                        })}
                      </motion.div>
                    </motion.div>
                  );
                })}
          </motion.div>
        </div>
      )}
    </>
  );
};

export default withAppWrap(
  Skills,
  "skills",
  "skills-container",
  classNames,
  HEADING_ID,
);
