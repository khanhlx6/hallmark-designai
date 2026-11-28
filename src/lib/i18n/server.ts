import { cookies } from 'next/headers';
import { DICTIONARY, LANG_COOKIE, normalizeLang, type Lang } from './dictionary';

export async function getServerLang(): Promise<Lang> {
  try {
    const store = await cookies();
    return normalizeLang(store.get(LANG_COOKIE)?.value);
  } catch {
    return 'en';
  }
}

export async function getServerDictionary() {
  const lang = await getServerLang();
  return { lang, t: DICTIONARY[lang] };
}
