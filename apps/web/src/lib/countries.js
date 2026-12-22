import { COUNTRY_CODES } from "@platform/engine/countries";

export function countryOptions() {
  let names = null;
  try { names = new Intl.DisplayNames(["en"], { type: "region" }); } catch { /* older browsers */ }
  return COUNTRY_CODES.map((c) => [c, (names && names.of(c)) || c]).sort((a, b) => a[1].localeCompare(b[1]));
}
