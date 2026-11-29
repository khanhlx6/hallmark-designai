'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DICTIONARY, LANG_COOKIE, normalizeLang, type Lang } from '@/lib/i18n/dictionary';

interface I18nContextValue {
  lang: Lang;
  setLang: (next: Lang) => void;
  t: (typeof DICTIONARY)[Lang];
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'en',
  setLang: () => {},
  t: DICTIONARY.en,
});

export function I18nProvider({
  initialLang,
  children,
}: {
  initialLang: Lang;
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const router = useRouter();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANG_COOKIE);
      if (saved === 'vi' || saved === 'en') {
        const norm = normalizeLang(saved);
        if (norm !== lang) {
          document.cookie = `${LANG_COOKIE}=${norm}; path=/; max-age=31536000; SameSite=Lax`;
          document.documentElement.lang = norm;
          setLangState(norm);
          router.refresh();
        }
      }
    } catch {
      // ignore storage errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setLang(next: Lang) {
    if (next === lang) return;
    setLangState(next);
    document.documentElement.lang = next;
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    try {
      window.localStorage.setItem(LANG_COOKIE, next);
    } catch {
      // ignore
    }
    router.refresh();
  }

  return (
    <I18nContext.Provider value={{ lang, setLang, t: DICTIONARY[lang] }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
