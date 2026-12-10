'use client';

import { createContext, useContext, useEffect, useState } from 'react';

export type AdminPortalLang = 'es' | 'en';

interface LanguageContextValue {
  lang: AdminPortalLang;
  setLang: (next: AdminPortalLang) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'es',
  setLang: () => {},
  toggleLang: () => {},
});

const STORAGE_KEY = 'leadradar_ui_lang';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AdminPortalLang>('es');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'es' || saved === 'en') {
        setLangState(saved);
      }
    } catch {
      // Ignorar restricciones de almacenamiento en navegador
    }
  }, []);

  function setLang(next: AdminPortalLang) {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignorar restricciones de almacenamiento en navegador
    }
  }

  function toggleLang() {
    setLang(lang === 'es' ? 'en' : 'es');
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
