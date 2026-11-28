import React, { createContext, useContext, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

const CasinoBettingContext = createContext(null);

export function CasinoBettingProvider({ children }) {
  const [isPreloaderActive, setIsPreloaderActive] = useState(false);
  const navigate = useNavigate();

  const triggerCasinoIntro = useCallback(() => {
    setIsPreloaderActive(true);
    navigate('/play');
  }, [navigate]);

  const completeCasinoIntro = useCallback(() => {
    setIsPreloaderActive(false);
    navigate('/play');
  }, [navigate]);

  return (
    <CasinoBettingContext.Provider
      value={{
        isPreloaderActive,
        setIsPreloaderActive,
        triggerCasinoIntro,
        completeCasinoIntro
      }}
    >
      {children}
    </CasinoBettingContext.Provider>
  );
}

export function useCasinoBetting() {
  const context = useContext(CasinoBettingContext);
  if (!context) {
    throw new Error('useCasinoBetting must be used within a CasinoBettingProvider');
  }
  return context;
}
