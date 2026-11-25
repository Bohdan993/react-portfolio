import React from "react";
import { withAppWrap } from "../../HOC";

import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { HiArrowRight, HiOutlineClipboardCheck } from "react-icons/hi";
import { RollText } from "../../Components/RollText";
import { useOpenSiteCheck } from "../../Components/SiteCheck";
import { images } from "../../Constants";
import { EASE_EMPHASIS } from "../../Constants/motion";

import "./Header.scss";

const classNames = [
  [
    "circle-1",
    "circle-position-3",
    "circle-type-1",
    "hidden",
    "circle-mobile-hidden",
  ],
  ["circle-2-hero", "circle-position-2-hero", "circle-type-3"],
  ["circle-3-hero", "circle-position-1-hero", "circle-type-2"],
  ["circle-4", "circle-position-5-hero", "circle-type-5"],
  ["circle-5", "circle-position-4", "circle-type-5", "circle-mobile-hidden"],
];

const Header = () => {
  // See withMotionWrap.js for why this supplements the app-level
  // MotionConfig reducedMotion="user" (which only zeroes transform props,
  // not opacity) - guarantees the hero text is immediately visible with no
  // animation at all when the user prefers reduced motion.
  const shouldReduceMotion = useReducedMotion();
  const { t, i18n } = useTranslation();
  const openSiteCheck = useOpenSiteCheck();
  // EN reads naturally as "A {role} from {location}" (matches the reference
  // screenshot's "A Creative Designer From New York" pattern) using the
  // existing hero_headline_line1/2 + hero_location keys verbatim. Simple
  // concatenation doesn't carry over to Ukrainian: hero_location is stored in
  // the nominative case ("Бердичів, Україна"), and a literal "з"/"із" (from)
  // preposition there requires the genitive case ("з Бердичева") to read as
  // correct Ukrainian - which would mean altering the translated string
  // itself (out of scope here). A bullet-separated "{role} · {location}"
  // composition is a standard, natural professional-bio pattern in Ukrainian
  // that sidesteps the case-agreement issue entirely without touching any
  // translation content - this is JSX-level composition logic, not new
  // translated copy, so EN/UK are allowed to differ in structure here.
  const isUkrainian = i18n.language && i18n.language.startsWith("uk");
  // The name is shown first name / last name on two stacked lines below md
  // (big centred display type); the real space between the spans keeps the
  // h1's accessible name and the desktop single-line look unchanged.
  const [firstName, ...otherNames] = t("bohdan").split(" ");
  const slideIn = {
    initial: {
      x: shouldReduceMotion ? 0 : -24,
      opacity: shouldReduceMotion ? 1 : 0,
    },
    whileInView: { x: 0, opacity: 1 },
    // 'some', not a fraction: at 400% zoom this column can be many
    // viewports tall - see withMotionWrap.js.
    viewport: { once: true, amount: "some", margin: "0px 0px -10% 0px" },
    transition: {
      duration: shouldReduceMotion ? 0 : 0.4,
      ease: EASE_EMPHASIS,
    },
  };
  return (
    <div className="flex flex-1 flex-row w-full h-full justify-center items-center pt-24 xxxl:pt-32 max-md:flex-col max-md:pt-20 [@media(orientation:landscape)_and_(max-height:500px)]:max-md:flex-row [@media(orientation:landscape)_and_(max-height:500px)]:max-md:items-start">
      {/* Text column. Below md it is display:contents so its two reveal
          blocks (greeting + name, then role + CTA + paragraph) become flex
          items of the root column and the round portrait can sit between
          them (name -> photo -> role -> CTA -> paragraph); each block runs
          the slide-in itself because a display:contents box can't be
          animated. From md up (and on short landscape phones) it is the
          same single column as before. */}
      <article className="flex-1 flex flex-col justify-center items-start h-full mx-8 max-md:contents [@media(orientation:landscape)_and_(max-height:500px)]:max-md:flex [@media(orientation:landscape)_and_(max-height:500px)]:max-md:w-full [@media(orientation:landscape)_and_(max-height:500px)]:max-md:mx-0 [@media(orientation:landscape)_and_(max-height:500px)]:max-md:items-center">
        <motion.div
          {...slideIn}
          className="w-full max-w-xl text-left max-md:text-center max-md:order-1"
        >
          {/* Small greeting line - was the shared .p-text style (App.scss)
                            plus a scoped .hero-greeting margin; both replicated inline
                            here as Tailwind utilities (font-size/color/line-height/the
                            >=2000px font bump, then the 0.5rem bottom margin). */}
          <p className="text-base text-left text-gray leading-body xxxl:text-lg mb-2 max-md:text-center max-md:mb-1">
            {t("hello_i_am")}
          </p>
          {/* Big headline is now the person's NAME (not the job title) -
                            matches the reference screenshot's hierarchy: greeting ->
                            name (dominant) -> colored role/location subline. Uppercase
                            is intentionally dropped for this element - names read
                            better un-shouted; About/Work keep their own capitalize
                            default untouched since their own .head-text/h1 usages are
                            unaffected by this component-scoped Tailwind conversion. */}
          <h1 className="text-5xl md:max-lg:text-[2.75rem] tracking-hero font-bold text-black capitalize text-left mb-5 max-md:text-center max-md:text-[clamp(2.5rem,13vw,4rem)] max-md:leading-[1.05] max-md:mb-3">
            <span className="max-md:block">{firstName}</span>{" "}
            <span className="max-md:block">{otherNames.join(" ")}</span>
          </h1>
        </motion.div>
        <motion.div
          {...slideIn}
          className="flex flex-col w-full max-w-xl text-left max-md:text-center max-md:items-center max-md:order-3"
        >
          {/* Colored "role + location" subline (replaces the old stacked
                            hero_headline_line1/hero_headline_line2 headline lines).
                            Role phrase in accent green, connecting words/location in
                            body gray. EN/UK compositions intentionally differ in word
                            order (see the isUkrainian comment above). */}
          <p className="text-2xl leading-tight text-gray mb-4 max-md:text-xl max-sm:text-lg max-md:order-1 max-md:mb-3">
            {isUkrainian ? (
              <>
                <span className="text-secondary-dark font-bold">
                  {t("hero_headline_line1")} {t("hero_headline_line2")}
                </span>{" "}
                · {t("hero_location")}
              </>
            ) : (
              <>
                {t("header.role_prefix", "A")}{" "}
                <span className="text-secondary-dark font-bold">
                  {t("hero_headline_line1")} {t("hero_headline_line2")}
                </span>{" "}
                {t("header.role_from", "from")} {t("hero_location")}
              </>
            )}
          </p>
          <p className="text-lg md:max-lg:text-base text-gray leading-body text-left mb-6 max-md:text-center max-md:border-l-0 max-md:pl-0 max-md:order-3 max-md:mb-0 max-md:mt-3 max-sm:text-base">
            {t("hero_subtext")}
          </p>
          {/* <ul>
            <li>{t("hero_bullet_1")}</li>
            <li>{t("hero_bullet_2")}</li>
          </ul> */}
          {/* Split/fused CTA (design refresh) - label + trailing-icon segments
                        as Tailwind utilities. The outer <a> keeps only the bare
                        `button--split` marker class (residual Header.scss) for the
                        shared 3-rule :focus/:focus:not(:focus-visible)/:focus-visible
                        focus-ring pattern (see Header.scss for why); every other
                        `.button` + `.button--split` declaration (layout, hover/active
                        lift+shadow, spacing) is now inline Tailwind. The shared
                        `.button` class itself (App.scss) is untouched, so Footer/Work's
                        plain `.button` usages are unaffected. Icon is decorative only -
                        the link's accessible name still comes from the visible label
                        text. */}
          <div className="flex flex-wrap gap-3 max-md:order-2 max-md:justify-center">
            <a
              className="button--split btn-roll inline-flex justify-center text-center cursor-pointer no-underline font-bold  transition-[transform,box-shadow] duration-base ease-standard hover:shadow-hover active:translate-y-px"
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
            {/* Secondary CTA: outlined, so "Let's talk" stays the main
                action. Same height as the split button (2px border +
                0.9rem - 2px padding). Opens the shared site audit dialog. */}
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={openSiteCheck}
              className="btn-roll inline-flex items-center justify-center gap-2 rounded-md border-2 border-secondary-dark bg-white/60 px-6 py-[calc(0.9rem-2px)] text-base font-bold text-secondary-dark cursor-pointer transition-shadow duration-base ease-standard hover:shadow-hover active:translate-y-px focus-visible:outline-(length:--focus-ring-width) focus-visible:outline-focus-ring focus-visible:outline-offset-(--focus-ring-offset)"
            >
              <HiOutlineClipboardCheck className="relative z-2 h-[1.25em] w-[1.25em]" aria-hidden="true" />
              <RollText>{t("header.audit_cta", "Order a site audit")}</RollText>
            </button>
          </div>
        </motion.div>
        {/* <div
                    className="app__header-badge"
                >
                    <div
                        className="badge-cmp app__flex"
                    >
                        <span>
                            
                        </span>
                        <div
                            style={{marginLeft: 20}}
                        >
                            <p
                                className="p-text"
                            >
                                {t('hello_i_am')}
                            </p>
                            <h1
                                className="head-text"
                            >
                                {t('bohdan')}
                            </h1>
                        </div>
                    </div>
                    <div
                        className="tag-cmp app__flex"
                    >
                            <p
                                className="p-text"
                            >
                                Веб розробник
                            </p>
                            <p
                                className="p-text"
                            >
                                Freelancer
                            </p>
                    </div>
                </div> */}
      </article>
      <motion.div
        initial={{ opacity: shouldReduceMotion ? 1 : 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: "some", margin: "0px 0px -10% 0px" }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.75 }}
        className="flex-1 h-full flex justify-center items-end relative max-md:order-2 max-md:h-auto max-md:flex-none max-md:items-center max-md:mb-4 [@media(orientation:landscape)_and_(max-height:500px)]:max-md:order-none [@media(orientation:landscape)_and_(max-height:500px)]:max-md:flex-1"
      >
        {/* Static decorative glow behind the portrait (design refresh) -
                    intentionally not a motion element: no animation, so it
                    can't interfere with the reduced-motion-aware fade above
                    on this same column. Sits behind the photo via z-index
                    (photo is z-[1] below). */}
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70%] aspect-square bg-[radial-gradient(circle,var(--secondary-color)_0%,transparent_70%)] opacity-15 blur-[60px] z-0 pointer-events-none"
          aria-hidden="true"
        ></div>
        {/* Below md the cut-out portrait is cropped to a round photo on a soft
            accent disc (reference layout); from md up this wrapper is
            display:contents so the desktop image is laid out exactly as
            before. aspect-square + an explicit width reserve the space. */}
        <div className="md:contents max-md:relative max-md:z-[1] max-md:aspect-square max-md:overflow-hidden max-md:rounded-full max-md:bg-[linear-gradient(160deg,var(--accent-100),var(--accent-200))] max-md:w-[max(150px,min(62vw,38vh,300px))] [@media(min-height:601px)_and_(max-height:700px)]:max-md:w-[max(150px,min(62vw,35vh))] [@media(max-height:600px)]:max-md:w-[max(150px,min(62vw,30vh))] [@media(orientation:landscape)_and_(max-height:500px)]:max-md:w-[min(60vh,300px)]">
          <img
            className="w-full object-contain z-[1] max-w-full md:max-xl:max-h-full max-md:h-full max-md:object-cover max-md:object-top"
            src={images.profile}
            alt={t("header.portrait_alt", "Portrait of Bohdan Trush")}
            width={528}
            height={658}
            decoding="async"
            fetchpriority="high"
          ></img>
        </div>

        {/* <motion.img
                    whileInView={{scale: [0, 1]}}
                    transition={{duration: 1, ease: "easeInOut"}}
                    src={images.circle}
                    alt="Profile Circle"
                    className="overlay_circle"
                >
                </motion.img> */}
      </motion.div>
      {/* <motion.div
                variants={variants}
                whileInView={variants.whileInView}
                className="app__header-circles"
            >
                {[images.redux, images.react, images.javascript, images.css, images.api].map((c, i)=>(
                    <div
                        className="circle-cmp app__flex"
                        key={`circle-${i}`}
                    >
                        <img
                            src={c}
                            alt="Circle"
                        >
                        </img>

                    </div>
                ))}
            </motion.div> */}
    </div>
  );
};

export default withAppWrap(Header, "home", "home-container", classNames);
