import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

if (process.env.NEXT_PRIVATE_STANDALONE === "true") {
  // Inside OpenNext: run actual Next.js build
  execSync("next build", { stdio: "inherit" });
} else {
  // Nothing should reach a deploy without passing the checks that cost seconds: the unit tests always, and on a build server
  // (where nobody is iterating) the linter too. `next build` type-checks, so that isn't repeated. SKIP_CHECKS=1 is the way out
  // when a build is needed from a tree that is known to be mid-change.
  const onBuildServer = Boolean(process.env.CI || process.env.WORKERS_CI || process.env.VERCEL);
  if (process.env.SKIP_CHECKS !== "1") {
    if (onBuildServer) execSync("npx eslint .", { stdio: "inherit" });
    execSync("npx vitest run", { stdio: "inherit" });
  }

  // Invoked directly by Cloudflare CI or local `npm run build`:
  // Run OpenNext adapter build, which will invoke `next build` with NEXT_PRIVATE_STANDALONE="true"
  execSync("npx opennextjs-cloudflare build", { stdio: "inherit" });

  // A deploy whose canonical links, sitemap and social cards all point at localhost is worse than no deploy, so a build that runs
  // on a build server refuses to finish if that is what it made (the previous deployment then stays live). It happens when
  // NEXT_PUBLIC_SITE_URL is missing and wrangler.jsonc has no `vars` to fall back on; see next.config.ts.
  if (onBuildServer) {
    const home = join(process.cwd(), ".next", "server", "app", "index.html");
    if (existsSync(home) && /<link rel="canonical" href="http:\/\/localhost/.test(readFileSync(home, "utf8"))) {
      console.error(
        "\nThe pages were built for http://localhost:3000, so every canonical link, the sitemap and the social cards would point there.\n" +
          "Set NEXT_PUBLIC_SITE_URL (a build variable) or `vars.NEXT_PUBLIC_SITE_URL` in wrangler.jsonc to the public address.\n",
      );
      process.exit(1);
    }
  }

  // Put the prerendered pages, manifest and social cards where the Worker reads them from (see open-next.config.ts). Without this
  // step they are missing at runtime and the manifest, the social cards and the home-screen icon answer 500. `opennextjs-cloudflare
  // deploy` does it too; doing it here as well means a plain `wrangler deploy` after this build is enough.
  execSync("npx opennextjs-cloudflare populateCache local", { stdio: "inherit" });

  // The pages are built; audit them the way a crawler sees them (titles, canonicals, structured data, the sitemap, robots rules).
  // It reads the prerendered HTML and makes no request, and it exits 1 on a failure, which stops the deploy. It imports a .ts file,
  // so the flag keeps it working on a Node 22 older than 22.18, where type stripping isn't on by default (newer ones ignore it).
  if (onBuildServer && process.env.SKIP_CHECKS !== "1") execSync("node --experimental-strip-types --no-warnings scripts/check-seo.mjs", { stdio: "inherit" });
}
