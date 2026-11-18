import React from "react";
import { useTranslation } from "react-i18next";

import { MdArrowDropDown, MdCheck } from "react-icons/md";

import './LanguageSelect.scss';

const languageMap = {
  en: { label: "EN", name: "English", dir: "ltr", active: true },
  uk: { label: "УКР", name: "Українська", dir: "ltr", active: false },
};

const LANGUAGE_CODES = Object.keys(languageMap);
// Navbar renders two instances (desktop row + mobile drawer), so the ids that
// wire aria-controls / aria-labelledby must be unique per instance. React 17
// has no useId, hence a module counter read once per instance.
let instanceCount = 0;



// `menuClassName` positions the popup; the default opens it below the trigger,
// right-aligned (desktop row). The mobile drawer passes its own position.
const LanguageSelect = ({ menuClassName = "right-0 top-full mt-2" }) => {
  const { t, i18n } = useTranslation();

  const [instanceId] = React.useState(() => {
    instanceCount += 1;
    return `language-select-${instanceCount}`;
  });
  const menuId = `${instanceId}-menu`;
  const menuLabelId = `${instanceId}-menu-label`;

  const baseLanguage = (i18n.resolvedLanguage || i18n.language || "en").split("-")[0];
  const selected = languageMap[baseLanguage] ? baseLanguage : "en";

  const [isOpen, setIsOpen] = React.useState(false);
  const rootRef = React.useRef(null);
  const triggerRef = React.useRef(null);
  const itemRefs = React.useRef({});

  React.useEffect(() => {
    document.body.dir = languageMap[selected].dir;
    document.documentElement.lang = selected;
  }, [isOpen, selected]);

  // Menu-button pattern (WAI-ARIA APG): opening moves focus to the checked item.
  React.useEffect(() => {
    if (isOpen) {
      itemRefs.current[selected].focus();
    }
  }, [isOpen, selected]);

  React.useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const closeOnOutsideClick = (event) => {
      if (!rootRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [isOpen]);

  const closeAndFocusTrigger = () => {
    setIsOpen(false);
    triggerRef.current.focus();
  };

  const selectLanguage = (code) => {
    i18n.changeLanguage(code);
    closeAndFocusTrigger();
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setIsOpen(true);
    }
  };

  const handleItemKeyDown = (event, code) => {
    const index = LANGUAGE_CODES.indexOf(code);
    const focusItemAt = (nextIndex) => {
      const wrapped = (nextIndex + LANGUAGE_CODES.length) % LANGUAGE_CODES.length;
      itemRefs.current[LANGUAGE_CODES[wrapped]].focus();
    };

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        focusItemAt(index + 1);
        break;
      case "ArrowUp":
        event.preventDefault();
        focusItemAt(index - 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        selectLanguage(code);
        break;
      case "Escape":
        event.preventDefault();
        closeAndFocusTrigger();
        break;
      case "Tab":
        // No preventDefault: closing and refocusing the trigger first lets the
        // browser's own Tab move on from the trigger, never from a hidden item.
        closeAndFocusTrigger();
        break;
      default:
        break;
    }
  };

  // Tailwind migration (step 8a) - `d-flex`/`justify-content-end`/
  // `align-items-center` were dead Bootstrap-style class names with no
  // matching CSS anywhere in this project (no Bootstrap dependency is
  // installed) - replaced with their real Tailwind equivalents below.
  // `language-select-trigger`/`language-select-item` are scoping hooks for
  // LanguageSelect.scss's shared focus-ring rule (same approach as
  // Navbar.scss's `.app__navbar-link`); the text styling mirrors Navbar's
  // desktop links (16px, semibold, `text-black`).
  const current = languageMap[selected];
  return (
      <div ref={rootRef} className="language-select-root relative flex justify-end items-center">
        <button
          ref={triggerRef}
          type="button"
          className="language-select-trigger inline-flex items-center py-2 pl-4 pr-2 text-base leading-body font-semibold text-black cursor-pointer transition-[color] duration-base ease-standard hover:text-secondary-dark xxxl:py-4 xxxl:pl-8 xxxl:pr-4"
          aria-haspopup="true"
          aria-expanded={isOpen}
          aria-controls={menuId}
          aria-label={`${current.label} (${current.name}). ${t("a11y.change_language", "Change language")}`}
          onClick={() => setIsOpen((wasOpen) => !wasOpen)}
          onKeyDown={handleTriggerKeyDown}
        >
          {current.label}
          <MdArrowDropDown aria-hidden="true" className="w-5 h-5" />
        </button>
        <div
          hidden={!isOpen}
          className={`absolute ${menuClassName} z-[3] min-w-[10rem] py-2 bg-white rounded-md shadow-overlay`}
        >
          <div id={menuLabelId} className="px-4 py-2 text-sm leading-body text-gray">
            {t("select_language")}
          </div>
          <ul id={menuId} role="menu" aria-labelledby={menuLabelId} className="m-0 p-0 list-none">
            {Object.keys(languageMap)?.map(item => (
              <li
                key={item}
                ref={(node) => { itemRefs.current[item] = node; }}
                role="menuitemradio"
                aria-checked={item === selected}
                lang={item}
                tabIndex={-1}
                className="language-select-item flex items-center justify-between gap-4 py-2 px-4 text-base leading-body font-semibold text-black cursor-pointer transition-[background-color] duration-base ease-standard hover:bg-primary"
                onClick={() => selectLanguage(item)}
                onKeyDown={(event) => handleItemKeyDown(event, item)}
              >
                <span>
                  {languageMap[item].label}
                  <span className="sr-only"> ({languageMap[item].name})</span>
                </span>
                {item === selected && <MdCheck aria-hidden="true" className="w-4 h-4" />}
              </li>
            ))}
          </ul>
        </div>
      </div>
  );
};

export default LanguageSelect;
