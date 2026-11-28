'use client';

import { useI18n } from './I18nProvider';

export function LanguageToggle() {
  const { lang, setLang } = useI18n();

  return (
    <div className="lang-seg" role="group" aria-label="Language / Ngôn ngữ">
      <button
        type="button"
        aria-pressed={lang === 'vi'}
        onClick={() => setLang('vi')}
        className="lang-pill"
        title="Tiếng Việt"
      >
        VI
      </button>
      <button
        type="button"
        aria-pressed={lang === 'en'}
        onClick={() => setLang('en')}
        className="lang-pill"
        title="English"
      >
        EN
      </button>
    </div>
  );
}
