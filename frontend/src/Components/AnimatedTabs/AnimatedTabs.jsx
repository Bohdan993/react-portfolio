import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

// Adapted from a Next.js/TSX/shadcn-style reference ("AnimatedTabs" - a
// sliding "bubble" highlight behind whichever tab is active) into this
// project's plain-JS convention - same category of adaptation as
// Masonry.jsx/FlipCards.jsx/TestimonialCarousel.jsx's own header comments:
//   - No "use client" (meaningless outside Next.js App Router).
//   - No TS `interface Tab` / `interface AnimatedTabsProps` - plain JSX
//     props, matching every other Components/* entry.
//   - No shadcn semantic tokens (`rounded-[--radius]`/`var(--radius)`,
//     `text-foreground`, `outline-ring`, `bg-primary`) - this project's own
//     real tokens are used instead (see class-by-class notes below).
//
// Controlled, not uncontrolled: the reference manages `activeTab` with its
// own internal `useState` and an optional `onChange` callback fired
// *alongside* that internal state. This component drops the internal state
// entirely and is fully controlled instead - `activeTab`/`onChange` are
// required props, sourced from and driving Work.jsx's own real
// `activeFilter` state (which actually filters the portfolio grid). An
// uncontrolled copy here would track visually but do nothing real - the
// exact "second, disconnected state" this adaptation avoids.
//
// `tabs` is a plain array of category strings (not `{id, label}` objects
// like the reference) - Work.jsx's real category list is just strings
// (`['HTML/CSS', 'Emails', 'React JS', 'Opencart', 'All']`), so each string
// serves as its own id, label, and React key. No id/label split to invent
// for data that's already flat.
//
// Design tokens, mapped from Work.jsx's own pre-existing filter-chip
// classes (see Work.jsx's `getFilterChipClasses`, now folded into this
// component instead of living alongside it):
//   - Radius: the chip shell already used `rounded-md` (`rounded-lg` at the
//     `xxxl:` breakpoint) from this project's own radius scale
//     (tailwind.config.js `borderRadius.md/lg`, sourced from index.css's
//     `--radius-md`/`--radius-lg`) - not shadcn's single `--radius` var.
//     The bubble reuses those exact same values so it never looks
//     mismatched against the chip shell it's supposed to sit flush inside.
//   - Accent: `bg-secondary` (this site's real brand accent, Ocean Breeze
//     green - the same blue-to-green substitution already made for Work.jsx's
//     own card restyle and TestimonialCarousel.jsx's center card), in place
//     of the reference's `bg-primary`.
//
// `mix-blend-difference` vs. explicit text colors: the reference relies on
// `mix-blend-difference` on the bubble so the tab label reads correctly
// wherever the bubble overlaps it, without needing separate active/inactive
// text-color classes. Tested live against this site's actual green
// (oklch(0.723 0.192 149.579)) and this project's real button/label text
// colors - the blend produced a muddy, low-contrast result (consistent with
// TestimonialCarousel.jsx's own documented finding that plain white text on
// this exact green measures ~2.9:1, failing WCAG AA - a blend mode built to
// auto-invert against arbitrary backdrops has no way to know that and can't
// be trusted to land on an accessible color here). Dropped in favor of this
// project's own established, already-accessible token pair instead - exactly
// the chip states Work.jsx's original `getFilterChipClasses` already used:
// `text-text-on-accent` while active (paired with the `bg-secondary` bubble,
// same pairing as Header.jsx's CTA and TestimonialCarousel.jsx's center
// card), `text-black` otherwise. The label sits in its own `relative z-10`
// span specifically so it paints above the bubble (an absolutely-positioned
// z-10 element otherwise paints above static in-flow text by default per
// CSS stacking order - the same reason the reference needed the blend mode
// in the first place) and reads as a plain, solid, accessible color instead
// of a blended one.
//
// `layoutId`: kept - it's the actual mechanism (framer-motion's
// shared-layout animation) that makes the highlight slide and resize
// between differently-sized/positioned chips as `activeTab` changes, rather
// than a fresh highlight abruptly appearing in the new spot. Scoped to a
// name specific to this instance (`work-filter-bubble`, not the reference's
// generic `bubble`) so it can never collide with any other `layoutId` this
// project introduces elsewhere. Confirmed no interaction with
// TestimonialCarousel.jsx's `layout`/`useIsPresent()` fix - that component
// uses plain `layout` (no `layoutId`) on a completely different section of
// the page, so there's no shared shared-layout group between the two even
// if both were mid-animation at once.
//
// Reduced motion: matches Masonry.jsx/TestimonialCarousel.jsx's own
// `useReducedMotion` pattern - collapses the spring to an instant `tween`
// rather than removing the highlight outright (the highlight is real
// state information - which filter is active - not a purely decorative
// effect, so under reduced motion it should still relocate, just without
// the springy motion).
//
// Button-theme audit (live user feedback pass, see Footer.jsx's submit-btn
// fix for the confirmed-missing case): deliberately NOT given Header.jsx CTA's
// hover-lift+shadow+active-press treatment. These tabs are a *selection*
// control (which filter is currently active, shown via the sliding
// `layoutId` bubble above) rather than a one-off action button - lifting/
// shadowing a chip on hover would read as "this is about to DO something"
// exactly like a CTA, which is the wrong affordance for "this SELECTS a
// filter, and stays selected/flat once it is." The existing
// `hover:bg-secondary-dark`/`active:bg-secondary-dark` color-swap already
// gives clear hover/press feedback appropriate to a toggle/tab, without
// borrowing a different control's motion language.
//
// Focus-visible: this project's own established convention (Work.scss's
// `.app__work-filter-item` rule, itself wrapping the shared `_focus.scss`
// mixin - see that file's own "never remove an outline: none without
// invoking this mixin" warning) is reused as-is via the same class name,
// rather than introducing a raw Tailwind `outline`/`focus-visible:` utility
// as a fourth, parallel focus style alongside the two others already in
// this codebase (Header.scss's `.button--split`, Skills.scss's
// `.app__skills-exp-work-toggle`).
//
// No shared `.p-text` class on the chip: it is deliberately unlayered (see
// index.css), so its `color: gray` beat every text-color utility here - the
// active label rendered gray on the green bubble (~2.1:1) and hover colors
// never applied. Its typography is reproduced with utilities instead
// (`text-base leading-body xxxl:text-lg`; its `text-left` has no effect on a
// single-line label inside a centered flex chip). Hover uses
// `secondary-dark` + white (~5.1:1) - black on `secondary-hover` was ~3.3:1.
//
// `transition-[color,background-color]`, not `transition-colors`: the latter
// also transitions `outline-color`, so on focus the ring faded in from the
// gray text color (`currentColor`) instead of showing the brand green at once.
const AnimatedTabs =({ tabs, activeTab, onChange, className = '' }) => {
    const shouldReduceMotion = useReducedMotion();
    const { t } = useTranslation();

    return (
        <div
            className={`flex flex-row justify-center items-center flex-wrap w-full ${className}`}
            role="group"
            aria-label={t('a11y.filter_works', 'Filter works by category')}
        >
            {tabs.map((tab) => {
                const isActive = activeTab === tab;

                return (
                    <div
                        key={tab}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isActive}
                        onClick={() => onChange(tab)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                                onChange(tab);
                            } else if (event.key === ' ') {
                                event.preventDefault();
                                onChange(tab);
                            }
                        }}
                        className={`app__work-filter-item relative app__flex text-base leading-body py-2 px-4 rounded-md font-bold cursor-pointer m-2 transition-[color,background-color] duration-base ease-standard xxxl:text-lg xxxl:py-4 xxxl:px-8 xxxl:rounded-lg ${
                            isActive
                                ? 'text-text-on-accent'
                                : 'bg-white text-black hover:bg-secondary-dark hover:text-white active:bg-secondary-dark active:text-white'
                        }`}
                    >
                        {isActive && (
                            <motion.span
                                layoutId="work-filter-bubble"
                                className="absolute inset-0 rounded-md bg-secondary xxxl:rounded-lg"
                                transition={{
                                    type: shouldReduceMotion ? 'tween' : 'spring',
                                    bounce: shouldReduceMotion ? 0 : 0.2,
                                    duration: shouldReduceMotion ? 0 : 0.6,
                                }}
                            />
                        )}
                        <span className="relative z-10">{tab}</span>
                    </div>
                );
            })}
        </div>
    );
};

export default AnimatedTabs;
