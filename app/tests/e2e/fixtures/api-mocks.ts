import { Page } from "@playwright/test";

import { UserInfo } from "~/httpClients/dekoratorenClient";
import type {
  InnsendteSoknaderResponse,
  InnsendtSkjemaResponse,
  OrganisasjonDto,
  OrganisasjonMedJuridiskEnhetDto,
  PersonMedFullmaktDto,
  SimpleOrganisasjonDto,
  UtkastListeResponse,
  UtsendtArbeidstakerSkjemaDto,
  VedleggDto,
  VentendeMotpartSoknaderResponse,
} from "~/types/melosysSkjemaTypes";

import { skjemaInnsendtKvittering } from "./test-data";

// Catch-all for backend-kall i e2e: returner 404 raskt slik at ingenting når
// vite-proxyen (som ellers spammer ECONNREFUSED i CI). Spec-spesifikke
// page.route()-kall registreres etterpå og overstyrer pga LIFO-prioritering.
export async function mockApiCatchAll(page: Page) {
  await page.route(/\/(api|nav-dekoratoren-api)\//, async (route) => {
    await route.fulfill({
      status: 404,
      contentType: "application/json",
      body: JSON.stringify({ error: "Not mocked in e2e" }),
    });
  });
}

export async function mockHentTilganger(
  page: Page,
  organisasjoner: OrganisasjonDto[],
) {
  await page.route("/api/hentTilganger", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(organisasjoner),
    });
  });
}

export async function mockHentTilgangerFeiler(page: Page) {
  await page.route("/api/hentTilganger", async (route) => {
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ message: "Det oppstod en uventet feil" }),
    });
  });
}

export async function mockArbeidsgivereIAareg(
  page: Page,
  arbeidsgivere: SimpleOrganisasjonDto[],
) {
  await page.route("/api/arbeidstaker/arbeidsgivere-i-aareg", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(arbeidsgivere),
    });
  });
}

export async function mockArbeidsgivereIAaregFeiler(page: Page) {
  await page.route("/api/arbeidstaker/arbeidsgivere-i-aareg", async (route) => {
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ message: "Det oppstod en uventet feil" }),
    });
  });
}

export async function mockUserInfo(page: Page, userInfo: UserInfo) {
  await page.route("/nav-dekoratoren-api/auth", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        authenticated: true,
        ...userInfo,
      }),
    });
  });
}

export async function mockFetchSkjema(
  page: Page,
  skjemaDto: UtsendtArbeidstakerSkjemaDto,
) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaDto.id}`,
    async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(skjemaDto),
        });
      }
    },
  );
}

export async function mockPostVirksomhetINorge(page: Page, skjemaId: string) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaId}/arbeidsgiverens-virksomhet-i-norge`,
    async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: "{}",
        });
      }
    },
  );
}

export async function mockPostUtenlandsoppdraget(page: Page, skjemaId: string) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaId}/utenlandsoppdraget`,
    async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: "{}",
        });
      }
    },
  );
}

export async function mockPostArbeidsstedIUtlandet(
  page: Page,
  skjemaId: string,
) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaId}/arbeidssted-i-utlandet`,
    async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: "{}",
        });
      }
    },
  );
}

export async function mockPostArbeidstakerensLonn(
  page: Page,
  skjemaId: string,
) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaId}/arbeidstakerens-lonn`,
    async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: "{}",
        });
      }
    },
  );
}

export async function mockPostTilleggsopplysninger(
  page: Page,
  skjemaId: string,
) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaId}/tilleggsopplysninger`,
    async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: "{}",
        });
      }
    },
  );
}

export async function mockPostVedleggValg(page: Page, skjemaId: string) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaId}/vedlegg`,
    async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: "{}",
        });
      }
    },
  );
}

export async function mockPostArbeidssituasjon(page: Page, skjemaId: string) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaId}/arbeidssituasjon`,
    async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: "{}",
        });
      }
    },
  );
}

export async function mockPostUtsendingsperiodeOgLand(
  page: Page,
  skjemaId: string,
) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaId}/utsendingsperiode-og-land`,
    async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: "{}",
        });
      }
    },
  );
}

export async function mockPostFamiliemedlemmer(page: Page, skjemaId: string) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaId}/familiemedlemmer`,
    async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: "{}",
        });
      }
    },
  );
}

export async function mockPostSkatteforholdOgInntekt(
  page: Page,
  skjemaId: string,
) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaId}/skatteforhold-og-inntekt`,
    async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: "{}",
        });
      }
    },
  );
}

export async function mockSendInnSkjema(page: Page, skjemaId: string) {
  await page.route(
    new RegExp(`/api/skjema/utsendt-arbeidstaker/${skjemaId}/send-inn`),
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ...skjemaInnsendtKvittering,
          skjemaId: skjemaId,
        }),
      });
    },
  );
}

export async function mockGetEregOrganisasjon(
  page: Page,
  navn = "Test Organisasjon AS",
) {
  await page.route("/api/ereg/organisasjon/*", async (route) => {
    if (route.request().method() !== "GET") {
      return;
    }

    // Extract the orgnr from the URL so the response matches the search value
    const url = route.request().url();
    const orgnrFromUrl = url.split("/api/ereg/organisasjon/", 2)[1];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ orgnr: orgnrFromUrl, navn }),
    });
  });
}

export async function mockGetUnderenheter(
  page: Page,
  underenheter: SimpleOrganisasjonDto[],
) {
  await page.route("/api/ereg/organisasjon/*/underenheter", async (route) => {
    if (route.request().method() !== "GET") {
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(underenheter),
    });
  });
}

export async function mockGetEregOrganisasjonMedJuridiskEnhet(
  page: Page,
  response?: OrganisasjonMedJuridiskEnhetDto,
) {
  await page.route(
    "/api/ereg/organisasjon-med-juridisk-enhet/*",
    async (route) => {
      if (route.request().method() !== "GET") {
        return;
      }

      const body =
        response ??
        (() => {
          const url = route.request().url();
          const orgnr = url.split(
            "/api/ereg/organisasjon-med-juridisk-enhet/",
            2,
          )[1];
          return {
            organisasjon: { orgnr, navn: "Test Organisasjon AS" },
            juridiskEnhet: { orgnr, navn: "Test Organisasjon AS" },
            erUnderenhet: true,
          };
        })();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    },
  );
}

/**
 * Mock der organisasjonsoppslaget gir 404 (manglende treff). Brukes for å teste
 * at OrganisasjonSoker viser nøytral infotekst i stedet for rød feilboks.
 */
export async function mockGetEregOrganisasjonMedJuridiskEnhetIkkeFunnet(
  page: Page,
) {
  await page.route(
    "/api/ereg/organisasjon-med-juridisk-enhet/*",
    async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 404,
          contentType: "application/json",
          body: JSON.stringify({ error: "Fant ingen organisasjon" }),
        });
      }
    },
  );
}

/**
 * Mock der organisasjonsoppslaget feiler med en tjenestefeil (500).
 */
export async function mockGetEregOrganisasjonMedJuridiskEnhetFeiler(
  page: Page,
  status = 500,
) {
  await page.route(
    "/api/ereg/organisasjon-med-juridisk-enhet/*",
    async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status,
          contentType: "application/json",
          body: JSON.stringify({ error: "Feil" }),
        });
      }
    },
  );
}

export async function setupApiMocksForArbeidsgiver(
  page: Page,
  skjema: UtsendtArbeidstakerSkjemaDto,
  tilganger: OrganisasjonDto[],
  testUserInfo: UserInfo,
) {
  await mockHentTilganger(page, tilganger);
  await mockUserInfo(page, testUserInfo);
  await mockFetchSkjema(page, skjema);
  await mockGetEregOrganisasjon(page);
  await mockGetEregOrganisasjonMedJuridiskEnhet(page);
  await mockPostVirksomhetINorge(page, skjema.id);
  await mockPostUtenlandsoppdraget(page, skjema.id);
  await mockPostArbeidsstedIUtlandet(page, skjema.id);
  await mockPostArbeidstakerensLonn(page, skjema.id);
  await mockPostTilleggsopplysninger(page, skjema.id);
  await mockPostVedleggValg(page, skjema.id);
  await mockSendInnSkjema(page, skjema.id);
}

export async function setupApiMocksForArbeidstaker(
  page: Page,
  skjema: UtsendtArbeidstakerSkjemaDto,
  userInfo: UserInfo,
) {
  await mockUserInfo(page, userInfo);
  await mockHentTilganger(page, []);
  await mockFetchSkjema(page, skjema);
  await mockPostArbeidssituasjon(page, skjema.id);
  await mockPostUtsendingsperiodeOgLand(page, skjema.id);
  await mockPostArbeidsstedIUtlandet(page, skjema.id);
  await mockGetEregOrganisasjon(page);
  await mockGetEregOrganisasjonMedJuridiskEnhet(page);
  await mockPostFamiliemedlemmer(page, skjema.id);
  await mockPostSkatteforholdOgInntekt(page, skjema.id);
  await mockPostTilleggsopplysninger(page, skjema.id);
  await mockPostVedleggValg(page, skjema.id);
  await mockSendInnSkjema(page, skjema.id);
}

export async function setupApiMocksForKombinert(
  page: Page,
  skjema: UtsendtArbeidstakerSkjemaDto,
  tilganger: OrganisasjonDto[],
  userInfo: UserInfo,
) {
  await mockHentTilganger(page, tilganger);
  await mockUserInfo(page, userInfo);
  await mockFetchSkjema(page, skjema);
  await mockGetEregOrganisasjon(page);
  await mockGetEregOrganisasjonMedJuridiskEnhet(page);
  // Arbeidsgiver steps
  await mockPostVirksomhetINorge(page, skjema.id);
  await mockPostUtenlandsoppdraget(page, skjema.id);
  await mockPostArbeidsstedIUtlandet(page, skjema.id);
  await mockPostArbeidstakerensLonn(page, skjema.id);
  // Arbeidstaker steps
  await mockPostArbeidssituasjon(page, skjema.id);
  await mockPostSkatteforholdOgInntekt(page, skjema.id);
  await mockPostFamiliemedlemmer(page, skjema.id);
  await mockPostUtsendingsperiodeOgLand(page, skjema.id);
  // Shared steps
  await mockPostTilleggsopplysninger(page, skjema.id);
  await mockPostVedleggValg(page, skjema.id);
  await mockSendInnSkjema(page, skjema.id);
}

// ============ Oversikt SoknadStarter mocks ============

export async function mockPersonerMedFullmakt(
  page: Page,
  personer: PersonMedFullmaktDto[],
) {
  await page.route("/api/representasjon/personer", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(personer),
    });
  });
}

export async function mockPersonerMedFullmaktFeiler(page: Page) {
  await page.route("/api/representasjon/personer", async (route) => {
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ message: "Det oppstod en uventet feil" }),
    });
  });
}

export async function mockVerifiserPerson(
  page: Page,
  response: { navn: string; fodselsdato: string },
) {
  await page.route("/api/arbeidstaker/verifiser-person", async (route) => {
    if (route.request().method() === "POST") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(response),
      });
    }
  });
}

// ============ Oversikt page mocks ============

export async function mockUtkastListe(
  page: Page,
  response: UtkastListeResponse,
) {
  await page.route(
    /\/api\/skjema\/utsendt-arbeidstaker\/utkast/,
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(response),
      });
    },
  );
}

export async function mockInnsendteSoknader(
  page: Page,
  response: InnsendteSoknaderResponse,
) {
  await page.route(
    "/api/skjema/utsendt-arbeidstaker/innsendte",
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(response),
      });
    },
  );
}

/**
 * Mock som returnerer ulike svar basert på søkeordet i POST-body.
 * Brukes for å teste søkefunksjonaliteten i innsendte søknader-tabellen.
 */
export async function mockInnsendteSoknaderMedSok(
  page: Page,
  responseMap: Record<string, InnsendteSoknaderResponse>,
  defaultResponse: InnsendteSoknaderResponse,
) {
  await page.route(
    "/api/skjema/utsendt-arbeidstaker/innsendte",
    async (route) => {
      const body = route.request().postDataJSON();
      const sok = body?.sok as string | undefined;
      const response =
        sok && Object.hasOwn(responseMap, sok)
          ? responseMap[sok]
          : defaultResponse;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(response),
      });
    },
  );
}

/**
 * Mock som returnerer HTTP 500 for innsendte søknader.
 * Brukes for å teste feilhåndtering i innsendte søknader-tabellen.
 */
export async function mockInnsendteSoknaderFeil(page: Page) {
  await page.route(
    "/api/skjema/utsendt-arbeidstaker/innsendte",
    async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ message: "Internal Server Error" }),
      });
    },
  );
}

export async function mockOpprettSoknad(page: Page, responseId: string) {
  await page.route(
    "/api/skjema/utsendt-arbeidstaker/opprett-med-kontekst",
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ id: responseId, status: "UTKAST" }),
      });
    },
  );
}

/**
 * Intercepts the opprett-soknad POST request and returns the request body.
 * Use this variant when you need to assert on the POST payload.
 */
export function interceptOpprettSoknad(
  page: Page,
  responseId: string,
): Promise<unknown> {
  return new Promise((resolve) => {
    void page.route(
      "/api/skjema/utsendt-arbeidstaker/opprett-med-kontekst",
      async (route) => {
        const body = route.request().postDataJSON();
        resolve(body);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ id: responseId, status: "UTKAST" }),
        });
      },
    );
  });
}

// ============ Vedlegg mocks ============

export async function mockHentVedlegg(
  page: Page,
  skjemaId: string,
  vedlegg: VedleggDto[] = [],
) {
  await page.route(
    new RegExp(`/api/skjema/${skjemaId}/vedlegg$`),
    async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(vedlegg),
        });
      }
    },
  );
}

export async function mockLastOppVedlegg(
  page: Page,
  skjemaId: string,
  response: VedleggDto,
) {
  await page.route(
    new RegExp(`/api/skjema/${skjemaId}/vedlegg$`),
    async (route) => {
      await (route.request().method() === "POST"
        ? route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(response),
          })
        : route.fallback());
    },
  );
}

export async function mockSlettVedlegg(page: Page, skjemaId: string) {
  await page.route(
    new RegExp(`/api/skjema/${skjemaId}/vedlegg/`),
    async (route) => {
      await (route.request().method() === "DELETE"
        ? route.fulfill({ status: 204 })
        : route.fallback());
    },
  );
}

export async function mockSlettVedleggFeil(page: Page, skjemaId: string) {
  await page.route(
    new RegExp(`/api/skjema/${skjemaId}/vedlegg/`),
    async (route) => {
      await (route.request().method() === "DELETE"
        ? route.fulfill({
            status: 500,
            contentType: "application/json",
            body: JSON.stringify({ message: "Internal Server Error" }),
          })
        : route.fallback());
    },
  );
}

// ============ Innsendt skjema mocks ============

export async function mockInnsendtSkjema(
  page: Page,
  skjemaId: string,
  response: InnsendtSkjemaResponse,
) {
  await page.route(
    new RegExp(`/api/skjema/utsendt-arbeidstaker/${skjemaId}/innsendt`),
    async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(response),
        });
      }
    },
  );
}

// ============ Feilhåndtering mocks ============

export async function mockPostFamiliemedlemmerFeil(
  page: Page,
  skjemaId: string,
) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaId}/familiemedlemmer`,
    async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ message: "Internal Server Error" }),
        });
      }
    },
  );
}

export async function mockSendInnSkjemaFeil(page: Page, skjemaId: string) {
  await page.route(
    new RegExp(`/api/skjema/utsendt-arbeidstaker/${skjemaId}/send-inn`),
    async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ message: "Internal Server Error" }),
      });
    },
  );
}

export async function mockSlettUtkastFeil(page: Page, skjemaId: string) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaId}`,
    async (route) => {
      await (route.request().method() === "DELETE"
        ? route.fulfill({
            status: 500,
            contentType: "application/json",
            body: JSON.stringify({ message: "Internal Server Error" }),
          })
        : route.fallback());
    },
  );
}

export async function mockHentVedleggFeil(page: Page, skjemaId: string) {
  await page.route(
    new RegExp(`/api/skjema/${skjemaId}/vedlegg$`),
    async (route) => {
      await (route.request().method() === "GET"
        ? route.fulfill({
            status: 500,
            contentType: "application/json",
            body: JSON.stringify({ message: "Internal Server Error" }),
          })
        : route.fallback());
    },
  );
}

// ============ Oversikt composite setup ============

export async function setupApiMocksForOversikt(
  page: Page,
  userInfo: UserInfo,
  organisasjoner: OrganisasjonDto[],
  utkast: UtkastListeResponse,
  innsendteSoknader: InnsendteSoknaderResponse,
) {
  await mockUserInfo(page, userInfo);
  await mockHentTilganger(page, organisasjoner);
  await mockGetEregOrganisasjon(page);
  await mockUtkastListe(page, utkast);
  await mockInnsendteSoknader(page, innsendteSoknader);
}

// ============ Feature toggles og motpart-CTA ============

export async function mockFeatureToggles(
  page: Page,
  toggles: Record<string, boolean>,
) {
  await page.route(/\/api\/featuretoggle(\?.*)?$/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(toggles),
    });
  });
}

export async function mockVentendeMotpartSoknader(
  page: Page,
  response: VentendeMotpartSoknaderResponse,
) {
  await page.route(
    "/api/skjema/utsendt-arbeidstaker/ventende-motpart-soknader",
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(response),
      });
    },
  );
}

export async function mockVentendeMotpartSoknaderFeiler(page: Page) {
  await page.route(
    "/api/skjema/utsendt-arbeidstaker/ventende-motpart-soknader",
    async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ message: "Det oppstod en uventet feil" }),
      });
    },
  );
}

export async function mockFetchSkjemaVersjonskonflikt(
  page: Page,
  skjemaId: string,
) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaId}`,
    async (route) => {
      await (route.request().method() === "GET"
        ? route.fulfill({
            status: 409,
            contentType: "application/json",
            body: JSON.stringify({
              message: "Utdatert skjemaversjon",
              error: "SKJEMA_DEFINISJON_VERSJON_UTDATERT",
            }),
          })
        : route.fallback());
    },
  );
}

export async function mockAaregSjekk(
  page: Page,
  skjemaId: string,
  harArbeidsforhold: boolean,
) {
  await page.route(
    `/api/skjema/utsendt-arbeidstaker/${skjemaId}/aareg-sjekk`,
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ harArbeidsforhold }),
      });
    },
  );
}
