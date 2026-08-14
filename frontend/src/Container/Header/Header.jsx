import React from "react";
import { withAppWrap } from "../../HOC";

import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { FaArrowRight } from "react-icons/fa";
import { images } from "../../Constants";

import "./Header.scss";

const classNames = [
  ["circle-1", "circle-position-3", "circle-type-1"],
  ["circle-2", "circle-position-2", "circle-type-3"],
  ["circle-3", "circle-position-1", "circle-type-2"],
  ["circle-4", "circle-position-5", "circle-type-5"],
  ["circle-5", "circle-position-4", "circle-type-5"],
];

const Header = () => {
  // See withMotionWrap.js for why this supplements the app-level
  // MotionConfig reducedMotion="user" (which only zeroes transform props,
  // not opacity) - guarantees the hero text is immediately visible with no
  // animation at all when the user prefers reduced motion.
  const shouldReduceMotion = useReducedMotion();
  const { t } = useTranslation();
  return (
    <div className="app__header app__flex">
      <motion.div
        initial={{
          x: shouldReduceMotion ? 0 : -24,
          opacity: shouldReduceMotion ? 1 : 0,
        }}
        whileInView={{ x: 0, opacity: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{
          duration: shouldReduceMotion ? 0 : 0.4,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="app__header-info"
      >
        <article className="app__preview-info">
          <div className="app__preview-text">
            {/* <p className="p-text" style={{ marginBottom: '0.75rem' }}>
                            {t('hello_i_am')} <strong>{t('bohdan')}</strong> &mdash; {t('hero_location')}
                        </p> */}
            {/* Only the last line gets the accent-color span, matching
                            the established heading convention used by Work
                            ("My <span>works</span>"), About ("Good <span>Design</span>"),
                            and Skills ("Skills & <span>Experience</span>") - the
                            surrounding text stays --black-color (.head-text's
                            default) and a single word/phrase gets
                            --secondary-color-dark via .head-text span in
                            App.scss. Previously the *entire* headline was
                            wrapped in one <span>, so 100% of the hero title
                            rendered accent-green instead of the black+accent
                            split used everywhere else on the page. */}
            <h1 className="head-text h1">
              {t("hero_headline_line1")}
              <br /> <span>{t("hero_headline_line2")}</span>
            </h1>
            <p className="head-subtext">{t("hero_subtext")}</p>
          </div>
          {/* <ul>
            <li>{t("hero_bullet_1")}</li>
            <li>{t("hero_bullet_2")}</li>
          </ul> */}
          {/* Split/fused CTA (design refresh) - label + trailing-icon
                        segments styled via the `.button--split` modifier in
                        Header.scss, layered on top of the shared `.button`
                        class (untouched) rather than replacing it, so
                        Footer/Work's plain `.button` usages are unaffected.
                        Icon is decorative only - the link's accessible name
                        still comes from the visible label text. */}
          <a className="button button--split" href="#footer">
            <span className="button--split__label">Let's talk</span>
            <span className="button--split__icon" aria-hidden="true">
              <FaArrowRight />
            </span>
          </a>
        </article>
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
      </motion.div>
      <motion.div
        initial={{ opacity: shouldReduceMotion ? 1 : 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.75 }}
        className="app__header-img"
      >
        {/* Static decorative glow behind the portrait (design refresh) -
                    intentionally not a motion element: no animation, so it
                    can't interfere with the reduced-motion-aware fade above
                    on this same column. Sits behind the photo via z-index
                    (photo is z-index: 1, see Header.scss). */}
        <div className="app__header-glow" aria-hidden="true"></div>
        <img src={images.profile} alt="Profile"></img>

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
