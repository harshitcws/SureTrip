import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  LanguageCode,
  TranslationKey,
  languageCodes,
  languageOptions,
  translations,
} from './translations';

type LanguageContextValue = {
  language: LanguageCode;
  languageName: string;
  setLanguage: (language: LanguageCode) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);
const languageStorageKey = 'suretrip:selected-language';

const isLanguageCode = (value: string): value is LanguageCode =>
  languageCodes.includes(value as LanguageCode);

export function LanguageProvider({children}: {children: React.ReactNode}) {
  const [language, setLanguage] = useState<LanguageCode>('en');

  useEffect(() => {
    let active = true;

    AsyncStorage.getItem(languageStorageKey)
      .then(storedLanguage => {
        if (active && storedLanguage && isLanguageCode(storedLanguage)) {
          setLanguage(storedLanguage);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  const persistLanguage = useCallback((nextLanguage: LanguageCode) => {
    setLanguage(nextLanguage);
    AsyncStorage.setItem(languageStorageKey, nextLanguage).catch(() => undefined);
  }, []);

  const value = useMemo<LanguageContextValue>(() => {
    const selected = languageOptions.find(item => item.code === language);

    return {
      language,
      languageName: selected?.nativeLabel ?? 'English',
      setLanguage: persistLanguage,
      t: key => translations[language][key] ?? translations.en[key],
    };
  }, [language, persistLanguage]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }

  return context;
}
