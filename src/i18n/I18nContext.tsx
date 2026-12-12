import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Language } from './language';
import {
  translate,
  translatePlural,
  type MessageKey,
  type MessageVars,
} from './messages';

export type Translate = (key: MessageKey, vars?: MessageVars) => string;
export type TranslatePlural = (baseKey: string, count: number, vars?: MessageVars) => string;

export interface I18nValue {
  language: Language;
  t: Translate;
  tp: TranslatePlural;
}

const I18nContext = createContext<I18nValue>({
  language: 'en',
  t: (key, vars) => translate('en', key, vars),
  tp: (baseKey, count, vars) => translatePlural('en', baseKey, count, vars),
});

export function I18nProvider({
  language,
  children,
}: {
  language: Language;
  children: ReactNode;
}) {
  const value = useMemo<I18nValue>(
    () => ({
      language,
      t: (key, vars) => translate(language, key, vars),
      tp: (baseKey, count, vars) => translatePlural(language, baseKey, count, vars),
    }),
    [language],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
