import React from "react";
import { useTranslation } from "react-i18next";

import ArrowDropDown from "@material-ui/icons/ArrowDropDown";

import Popover from "@material-ui/core/Popover";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import ListSubheader from "@material-ui/core/ListSubheader";
import { Button } from "@material-ui/core";

import './LanguageSelect.scss';

const languageMap = {
  en: { label: "EN", dir: "ltr", active: true },
  uk: { label: "УКР", dir: "ltr", active: false },
};



const LanguageSelect = () => {
  const { t, i18n } = useTranslation();

  const baseLanguage = (i18n.resolvedLanguage || i18n.language || "en").split("-")[0];
  const selected = languageMap[baseLanguage] ? baseLanguage : "en";

  const [menuAnchor, setMenuAnchor] = React.useState(null);

  React.useEffect(() => {
    document.body.dir = languageMap[selected].dir;
    document.documentElement.lang = selected;
  }, [menuAnchor, selected]);

  // Tailwind migration (step 8a) - `d-flex`/`justify-content-end`/
  // `align-items-center` were dead Bootstrap-style class names with no
  // matching CSS anywhere in this project (no Bootstrap dependency is
  // installed) - replaced with their real Tailwind equivalents below.
  // `language-select-root` is kept as-is: it's not a styling class of its
  // own, it's the scoping selector LanguageSelect.scss's MUI overrides key
  // off (see that file - kept as scoped SCSS rather than moved to inline
  // Tailwind classes on the MUI <Button>/<ListItem>, because a
  // same-specificity Tailwind utility class on those components would tie
  // with MUI's own JSS-injected default hover rules, and JSS inserts its
  // <style> tags after the page's compiled CSS bundle - so on a cascade tie
  // MUI's own style would silently win and the Tailwind override would
  // never render).
  return (
      <div className="language-select-root flex justify-end items-center">
        <Button onClick={({ currentTarget }) => setMenuAnchor(currentTarget)} disableRipple>
          {languageMap[selected].label}
          <ArrowDropDown fontSize="small" />
        </Button>
        <Popover
          open={!!menuAnchor}
          anchorEl={menuAnchor}
          onClose={() => setMenuAnchor(null)}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "right"
          }}
          transformOrigin={{
            vertical: "top",
            horizontal: "right"
          }}
        >
          <div>
            <List>
              <ListSubheader>{t("select_language")}</ListSubheader>
              {Object.keys(languageMap)?.map(item => (
                <ListItem
                  className="language-list-item"
                  button
                  key={item}
                  onClick={() => {
                    i18n.changeLanguage(item);
                    setMenuAnchor(null);
                  }}
                  disableRipple
                >
                  <span>
                    {languageMap[item].label}
                  </span>
                </ListItem>
              ))}
            </List>
          </div>
        </Popover>
      </div>
  );
};

export default LanguageSelect;
