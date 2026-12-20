import { parseAsString } from "nuqs";

export const voicesSearchParams = {
  query: parseAsString.withDefault(""),
  category: parseAsString.withDefault(""),
  language: parseAsString.withDefault(""),
  region: parseAsString.withDefault(""),
};
