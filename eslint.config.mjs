import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      // eslint-plugin-react-hooks 7 added rules that prepare code for the React Compiler: no setState in an effect body, no
      // reading a ref or calling Date.now() while rendering, no writes to a captured value. This site doesn't use the compiler,
      // and the patterns they flag are deliberate (a page reads localStorage and the link in an effect after mount so the
      // static HTML still matches, the editor mirrors state into refs, sample data takes the time once). The two rules that
      // catch real bugs, rules-of-hooks and exhaustive-deps, stay on.
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/refs": "off",
      "react-hooks/immutability": "off",
      "react-hooks/purity": "off",
    },
  },
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Build output and tooling that isn't part of the site's source.
    ".open-next/**",
    ".wrangler/**",
    "coverage/**",
    // The promo video tooling is a set of one-off scripts with their own renders.
    "promo/**",
  ]),
]);
