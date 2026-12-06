// The few things you'd change to re-render the ad for a different address or call to action.

export const SITE = process.env.SITE ?? "https://valwidgets.live";

/** What the end card says. The address is shown without "https://". */
export const AD = {
  name: "Tally",
  address: new URL(SITE).host,
  tagline: "Free Valorant rank overlay",
  cta: "Link in bio",
};
