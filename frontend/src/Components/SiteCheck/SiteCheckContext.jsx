import React, { createContext, useCallback, useContext, useRef } from "react";

import SiteCheckDialog from "./SiteCheckDialog";

// One "Order a site audit" dialog for the whole page; any button opens it
// with useOpenSiteCheck() (the hero button and the free-check banner).
// Outside a provider the hook returns a no-op, so a component rendered on its
// own (e.g. in a unit test) still works.
const SiteCheckContext = createContext(() => {});

export const SiteCheckProvider = ({ children }) => {
  const dialogRef = useRef(null);
  const openSiteCheck = useCallback(() => dialogRef.current?.open(), []);

  return (
    <SiteCheckContext.Provider value={openSiteCheck}>
      {children}
      <SiteCheckDialog ref={dialogRef} />
    </SiteCheckContext.Provider>
  );
};

export const useOpenSiteCheck = () => useContext(SiteCheckContext);
