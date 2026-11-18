import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import en from "./locales/en/translation.json";
import uk from "./locales/uk/translation.json";

const fallbackLng = ["en"];
const availableLanguages = ["en", "uk"];

// Bundled (not fetched over HTTP) so i18n is ready before the first render
// and useTranslation never suspends.
const resources = {
  en: { translation: en },
  uk: { translation: uk }
};


i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,

    initImmediate: false,

    fallbackLng,

    debug: false,

    supportedLngs: availableLanguages,

    interpolation: {
      escapeValue: false
    }
  });

export default i18n;
