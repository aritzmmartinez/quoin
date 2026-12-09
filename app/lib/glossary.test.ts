import { describe, expect, it } from "vitest";

import { en } from "./i18n/en";
import { es } from "./i18n/es";

const shape = (terms: typeof es.glossary.terms) =>
  terms.map(({ topic, where }) => ({ topic, where }));

describe("glossary", () => {
  it("files every term under the same topic and places in both locales", () => {
    expect(shape(en.glossary.terms)).toEqual(shape(es.glossary.terms));
    for (const entry of es.glossary.terms)
      expect(entry.where.length).toBeGreaterThan(0);
  });

  it("never sends nominal versus real to the tax view, which is always nominal", () => {
    const real = es.glossary.terms.find(
      (entry) => entry.term === "Nominal frente a real",
    );
    expect(real?.where).not.toContain("tax");
  });
});
