import { describe, expect, it } from "vitest";

import { Representasjonstype } from "~/types/melosysSkjemaTypes.ts";

import { soknadStarterSchema } from "./soknadStarterSchema";

const skjemadata = {
  representasjonstype: Representasjonstype.DEG_SELV,
  arbeidstaker: { fnr: "12345678901" },
};

describe("soknadStarterSchema", () => {
  it.each([null, undefined])(
    "gir oversettbar valideringsfeil for tom arbeidsgiver (%s)",
    (arbeidsgiver) => {
      const resultat = soknadStarterSchema.safeParse({
        ...skjemadata,
        arbeidsgiver,
      });

      expect(resultat.success).toBe(false);
      expect(resultat.error?.issues).toEqual([
        expect.objectContaining({
          path: ["arbeidsgiver"],
          message: "oversiktFelles.valideringManglerArbeidsgiver",
        }),
      ]);
    },
  );

  it("tar med valgt arbeidsgiver i innsendingen", () => {
    const arbeidsgiver = { orgnr: "999999999", navn: "Testvirksomhet" };
    const resultat = soknadStarterSchema.parse({
      ...skjemadata,
      arbeidsgiver,
    });

    expect(resultat.request.arbeidsgiver).toEqual(arbeidsgiver);
  });
});
