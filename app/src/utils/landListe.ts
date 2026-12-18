import type { TFunction } from "i18next";

import type { LandKode } from "~/types/melosysSkjemaTypes.ts";

import { mapToSupportedLanguage } from "./languages.ts";

/**
Formaterer landene som en lesbar liste, f.eks. «Sverige, Danmark og Finland».
*/
export function formaterLandListe(
  landKoder: readonly LandKode[],
  t: TFunction,
  språk: string,
): string {
  return new Intl.ListFormat(mapToSupportedLanguage(språk), {
    type: "conjunction",
  }).format(landKoder.map((kode) => t(`land.${kode}`)));
}

/**
Rekkefølgen på landene har ingen betydning.
*/
export function erSammeLand(
  a: readonly LandKode[] | undefined,
  b: readonly LandKode[] | undefined,
): boolean {
  if (!a || !b || a.length !== b.length) return false;
  const settB = new Set(b);
  return a.every((kode) => settB.has(kode));
}

/**
Setter inn landnavnet der skjemadefinisjonen har plassholderen `{land}`.
*/
export function medLandILedetekst(
  ledetekst: string,
  land: LandKode | undefined,
  t: TFunction,
): string {
  return land
    ? ledetekst.replaceAll("{land}", () => t(`land.${land}`))
    : ledetekst;
}
