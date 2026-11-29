import { useState } from "react";
import { useRevalidator, useRouteLoaderData } from "react-router";

import {
  DEFAULT_LOCALE,
  intlTag,
  type Locale,
  LOCALE_COOKIE,
  LOCALE_KEYS,
  useCopy,
  writePreferenceCookie,
} from "~/lib";

import { SegmentedButtons } from "./Segmented";

const ENDONYM: Record<Locale, string> = { es: "Español", en: "English" };

type RootData = { locale?: Locale };

export function LocaleSetting() {
  const t = useCopy();
  const root = useRouteLoaderData("root") as RootData | undefined;
  const [locale, setLocale] = useState<Locale>(root?.locale ?? DEFAULT_LOCALE);
  const revalidator = useRevalidator();

  function select(next: Locale) {
    if (next === locale) return;
    writePreferenceCookie(LOCALE_COOKIE, next);
    setLocale(next);
    void revalidator.revalidate();
  }

  return (
    <SegmentedButtons
      label={t.settings.preferences.language.label}
      value={locale}
      onSelect={select}
      segments={LOCALE_KEYS.map((key) => ({
        key,
        label: ENDONYM[key],
        hint: intlTag(key),
      }))}
    />
  );
}
