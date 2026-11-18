import React, {useState, useEffect} from 'react';
import {AiFillEye, AiFillGithub} from 'react-icons/ai';
import { motion, useReducedMotion } from 'framer-motion';
import {withAppWrap, withMotionWrap} from '../../HOC';
import { useTranslation } from "react-i18next";

import { urlFor, client } from '../../Api/sanity';
import { Masonry } from '../../Components/Masonry';
import { AnimatedTabs } from '../../Components/AnimatedTabs';
import { SectionTitle } from '../../Components/SectionTitle';
import { RoundIconButton } from '../../Components/RoundIconButton';
import './Work.scss';

// Put on the section <h2> and used by withAppWrap (bottom of this file) as the
// section's aria-labelledby target.
const HEADING_ID = 'work-heading';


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
    ['circle-2', 'circle-position-3-work', 'circle-type-1'],
    ['circle-2', 'circle-position-4-work', 'circle-type-3'],
    ['circle-3', 'circle-position-7', 'circle-type-2'],
    ['circle-3', 'circle-position-8', 'circle-type-4'],
    ['circle-4', 'circle-position-1-work', 'circle-type-5'],
    ['circle-5', 'circle-position-6-work', 'circle-type-5'],
]

// Project previews are object-cover'd into a fixed-height box (230px, 350px
// from xxxl), so their drawn width is the larger of the box width and box
// height x image aspect (the Sanity previews are 4:3 -> 307px / 467px).
// Box width = Masonry column (columns-1 / sm:2 / lg:3 / xxl:4, 16px gap,
// inside `.app__container`: 1440px cap, 16/20/24px side padding from 0/md/lg)
// minus the card's 2 x 16px padding. Widest box per range, measured at the
// top of each range (no scrollbar): <576 100vw - 64px; 576-767 328px (2 cols);
// 768-991 436px (2 cols); 992-1399 408px (3 cols); 1400-1999 304px (4 cols,
// below the 307px height bound); 2000+ 304px wide but 350px tall -> 467px.
const PREVIEW_WIDTHS = [400, 800, 1200];
const PREVIEW_SIZES = '(min-width: 125rem) 467px, (min-width: 87.5rem) 307px, (min-width: 62rem) 408px, (min-width: 48rem) 436px, (min-width: 36rem) 328px, calc(100vw - 64px)';

const getPreviewSrcSet = (image) =>
    PREVIEW_WIDTHS.map((width) => `${urlFor(image).width(width).url()} ${width}w`).join(', ');

// Loading placeholders: exactly one row of card-sized boxes - a box only
// shows once Masonry has a column for it (columns-1/sm:2/lg:3/xxl:4) - in a
// grid with Masonry's own column count and gap, so the section is already
// (at least) its loaded height while Sanity answers instead of growing by a
// row of cards and pushing the page down. The preview box matches a real
// card's (p-4 + 230px, 350px from xxxl); the body has the measured height of
// a real card's title, description line and tag pill (139px, 134px below sm,
// 160px from xxxl). `max-sm:mb-4`: in a single column Masonry keeps its
// item's bottom margin; with 2+ columns it is dropped at the column end.
const PLACEHOLDER_CARD_VISIBILITY = ['', 'hidden sm:block', 'hidden lg:block', 'hidden xxl:block'];

const WorkCardPlaceholders = () => (
    <div
        data-testid="work-placeholders"
        aria-hidden="true"
        className="grid w-full gap-4 max-sm:mb-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xxl:grid-cols-4"
    >
        {PLACEHOLDER_CARD_VISIBILITY.map((visibility, index) => (
            <div key={index} className={`rounded-xl bg-white/60 motion-safe:animate-pulse ${visibility}`}>
                <div className="p-4">
                    <div className="h-[230px] rounded-md bg-white/70 xxxl:h-[350px]" />
                </div>
                <div className="h-[139px] p-5 max-sm:h-[134px] xxxl:h-[160px] xxxl:p-6">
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
const FILTERS = ['HTML/CSS', 'Emails', 'React JS', 'Opencart', 'All'];


const Work = () => {

    const { t } = useTranslation();
    const shouldReduceMotion = useReducedMotion();
    const [activeFilter, setActiveFilter] = useState('All');
    const [works, setWorks] = useState([]);
    const [filterWork, setFilterWork] = useState([]);
    const [error, setError] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    // Polite screen-reader message for the filtered result count. Stays empty
    // until a filter is chosen, so nothing is announced on first render.
    const [resultAnnouncement, setResultAnnouncement] = useState('');


    // AnimatedTabs shows each tab string as-is, so it gets the translated
    // labels and a clicked label is mapped back to its filter value.
    const filterLabels = {
        All: t('work.filter_all', 'All'),
        Emails: t('work.filter_emails', 'Emails'),
    };
    const getFilterLabel = (filter) => filterLabels[filter] ?? filter;
    const getFilterByLabel = (label) => FILTERS.find((filter) => getFilterLabel(filter) === label);

    const onClickHandler = (category) => {
        setActiveFilter(category);

        const nextWorks = category === "All" ? works : works.filter(work=>work.tags.includes(category));
        setFilterWork(nextWorks);
        setResultAnnouncement(t('a11y.works_shown', 'Showing {{count}} projects', { count: nextWorks.length }));
    }

    useEffect(()=>{
        const query = '*[_type == "works"]';

        client.fetch(query)
            .then((data)=> {
                setWorks(data);
                setFilterWork(data);
            })
            .catch(() => {
                setError(true);
            })
            .finally(() => {
                setIsLoading(false);
            })
    }, []);

    return (
        <>
            <SectionTitle id={HEADING_ID} lead={t('my')} accent={t('works')} />
            <AnimatedTabs
                tabs={FILTERS.map(getFilterLabel)}
                activeTab={getFilterLabel(activeFilter)}
                onChange={(label) => onClickHandler(getFilterByLabel(label))}
                className="mt-16 mb-8"
            />
            <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">{resultAnnouncement}</div>
            {/* Masonry (Round 5): CSS-columns layout (Components/Masonry) replaces
                the previous `flex flex-wrap justify-center items-center`
                container. Round 4c's per-item AnimatePresence enter/exit
                (replacing the old setTimeout(500) opacity-swap crossfade
                that blanked the whole grid for ~500ms on every filter click)
                is unchanged in behavior - it now lives inside Masonry.jsx
                itself rather than here, which is a component-boundary
                necessity, not a behavior change: see Masonry.jsx's own
                header comment for exactly why AnimatePresence has to wrap
                its own per-child map rather than being wrapped around this
                array from the outside. Everything below (each card's own
                content, motion props, the `_id`-stable key from the F6 fix,
                the hover-reveal overlay, the urlFor null-guard) is untouched. */}
            {isLoading && (
                <>
                    <div role="status" className="sr-only">{t('a11y.loading_works', 'Loading projects')}</div>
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
                // data-dependent Masonry grid is swapped out.
                <p role="alert" className="inline-block bg-white text-danger font-bold text-lg leading-tight rounded-md px-3 py-2 mt-8">
                    {t('work.load_error', 'Something went wrong loading these projects. Please try again later.')}
                </p>
            ) : (
            <Masonry>
                {filterWork.map((work)=>{
                    return(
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
                        // The fixed `w-[270px]`/`m-8` sizing is dropped: Masonry's own
                        // column-gap (`gap-4`) and per-item wrapper (`break-inside-avoid
                        // mb-4`) already provide the gutter/spacing a masonry layout needs,
                        // so the card itself now sizes to `w-full` of its column - keeping
                        // the old `m-8` alongside `w-full` would have pushed the card wider
                        // than its column (100% + horizontal margins), reintroducing the
                        // overflow class of bug Masonry.jsx's own `w-full max-w-full` fix
                        // just closed one layer up.
                        <motion.div className='group rounded-xl border-0 overflow-hidden bg-white text-black cursor-pointer shadow-overlay transition-[translate] duration-base ease-standard hover:translate-y-lift-md w-full'
                            key={work._id}
                            initial={{ opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : -16 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: 'easeInOut' }}
                        >
                            {/* Reference's `relative overflow-hidden p-4` image wrapper - the
                                p-4 breathing room also means the image's own
                                group-hover:scale-105 zoom grows into the padding rather than
                                getting hard-clipped at the image's own rounded corners. The
                                inner div below (unchanged bounds/positioning) is still exactly
                                what the hover-reveal overlay is absolutely positioned against,
                                so the eye/github overlay keeps covering only the image, not
                                this new padding. */}
                            <div className="relative overflow-hidden p-4">
                                <div className="app__flex w-full h-[230px] relative xxxl:h-[350px]"
                                >
                                    {/* alt="": decorative preview - the project title is the visible <h3> right below. */}
                                    {work.image && <img className="w-full h-full rounded-md object-cover transition-transform duration-base ease-standard group-hover:scale-105" src={urlFor(work.image).width(800).url()} srcSet={getPreviewSrcSet(work.image)} sizes={PREVIEW_SIZES} loading="lazy" decoding="async" alt=""/>}
                                    {/* Below lg (phones/tablets) there's no reliable hover, so the
                                        links are always shown - as a transparent bottom-right row
                                        rather than the full dark overlay, so the preview stays visible.
                                        The hover fade is CSS (`hover:`) rather than framer-motion's
                                        whileHover: framer left an inline `opacity: 0` behind on
                                        pointer-leave, which beat both max-lg:opacity-100 and
                                        group-focus-within:opacity-100. */}
                                    <div
                                        className="app__flex absolute inset-0 w-full h-full bg-black-500 rounded-md opacity-0 transition-opacity duration-base ease-standard hover:opacity-100 group-focus-within:opacity-100 max-lg:opacity-100 max-lg:bg-transparent max-lg:items-end max-lg:justify-end"
                                    >
                                        <RoundIconButton
                                            as={motion.a}
                                            size="lg"
                                            href={work.projectLink}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="app__work-hover-link m-4"
                                            label={t('a11y.work_live_demo', '{{title}} – live demo (opens in a new tab)', { title: work.title })}
                                            whileInView={{scale: [0, 1]}}
                                            viewport={{ once: true }}
                                            whileHover={{scale: [1, 0.9]}}
                                            transition={{duration: 0.25}}
                                        >
                                            <AiFillEye aria-hidden="true"/>
                                        </RoundIconButton>
                                        <RoundIconButton
                                            as={motion.a}
                                            size="lg"
                                            href={work.codeLink}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="app__work-hover-link m-4"
                                            label={t('a11y.work_source_code', '{{title}} – source code (opens in a new tab)', { title: work.title })}
                                            whileInView={{scale: [0, 1]}}
                                            viewport={{ once: true }}
                                            whileHover={{scale: [1, 0.9]}}
                                            transition={{duration: 0.25}}
                                        >
                                            <AiFillGithub aria-hidden="true"/>
                                        </RoundIconButton>
                                    </div>
                                </div>
                            </div>
                            <div className="p-5 xxxl:p-6">
                                <h3 className="text-lg font-bold text-black text-left xxxl:text-xl max-sm:text-base leading-body mb-2 transition-colors duration-base ease-standard group-hover:text-secondary-dark">
                                    {work.title}
                                </h3>
                                <p className="p-text">{work.description}</p>
                                <div className="mt-3 flex items-center text-sm">
                                    <span className="bg-secondary-light text-secondary-dark px-2 py-1 rounded-full">
                                        {work.tags[0]}
                                    </span>
                                </div>
                            </div>
                        </motion.div>
                    )
                })}
            </Masonry>
            )}
        </>
    );
};

// 'flex-1 w-full flex-col' replaces Work.scss's `.app__works` (Tailwind
// migration step 5) - same convention as About.jsx/Skills.jsx: withMotionWrap
// concatenates this string with its own hardcoded 'app__flex' onto the same
// motion.div, so the two class-sets combine exactly as `.app__works.app__flex`
// did before.
export default withAppWrap(withMotionWrap(Work, 'flex-1 w-full flex-col'), 'work', 'work-container', classNames, HEADING_ID);
