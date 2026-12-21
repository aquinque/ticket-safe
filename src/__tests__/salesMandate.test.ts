import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { SALES_MANDATE_TEXT, SALES_MANDATE_TERMS_SENTENCE, SALES_MANDATE_VERSION } from "../lib/salesMandate";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("the organiser sales mandate", () => {
  const migration = read("supabase/migrations/20261221100000_organizer_sales_mandate.sql");

  it("is stored by the database with the same words and version the organiser reads", () => {
    expect(migration).toContain(`c_version CONSTANT text := '${SALES_MANDATE_VERSION}';`);
    expect(migration).toContain(`c_text CONSTANT text := '${SALES_MANDATE_TEXT.replace(/'/g, "''")}';`);
  });

  it("says who sells and in whose name the money is collected", () => {
    expect(SALES_MANDATE_TEXT).toContain("my organisation is the seller");
    expect(SALES_MANDATE_TEXT).toContain("in its name and on its behalf");
    expect(SALES_MANDATE_TERMS_SENTENCE).toBe(
      "For tickets sold directly by an organiser, the organiser is the seller. TicketSafe sells the tickets and collects payment in the organiser's name and on its behalf.",
    );
  });

  it("is asked in Studio and recorded by accept_sales_mandate", () => {
    const gate = read("src/components/studio/StudioAccessGate.tsx");
    expect(gate).toContain("SALES_MANDATE_TEXT");
    expect(gate).toContain('rpc("accept_sales_mandate"');
  });
});

describe("the Terms", () => {
  const terms = read("src/pages/TermsConditions.tsx");

  it("state the mandate to buyers and to organisers", () => {
    expect(terms).toContain("{SALES_MANDATE_TERMS_SENTENCE}");
    expect(terms).toContain("5.5 Organisers: Sales Mandate");
  });

  it("name the consumer mediator", () => {
    expect(terms).toContain("10.2 Consumer Mediation");
    expect(terms).toContain("CMAP");
    expect(terms).toContain("L611-1");
  });

  it("no longer reserve the service to students or promise escrow", () => {
    expect(terms).not.toMatch(/exclusively available to verified university students/i);
    expect(terms).not.toMatch(/university email/i);
    expect(terms).not.toMatch(/escrow/i);
  });
});
