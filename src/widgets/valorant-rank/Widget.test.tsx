import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { currentStreak } from "@/lib/session";
import { tierName } from "@/lib/tiers";
import { LAYOUT_IDS, defaults, hasLayoutGlow, isRichLayout, readConfig, type Layout } from "./definition";
import { SAMPLE_ACT, SAMPLE_KD, sampleRank, type SampleVariant } from "./sample";
import { RankWidget } from "./Widget";

// The renderer is pure, so every layout can be drawn to a string with no browser. This is the guard for the layouts' branching:
// a layout that throws, shows the wrong tiles, or loses its markers fails here instead of in somebody's OBS scene.

const NOW = Date.UTC(2026, 10, 26, 12);
const VARIANTS: SampleVariant[] = ["diamond", "immortal", "radiant", "unrated"];

type Options = { variant?: SampleVariant | null; show?: string; kd?: boolean };

function render(layout: Layout, { variant = "diamond", show, kd = true }: Options = {}) {
  const config = readConfig({ ...defaults, layout, ...(show === undefined ? {} : { show }) });
  const data = variant === null ? null : sampleRank(NOW, variant);
  return renderToStaticMarkup(<RankWidget config={config} data={data} icons={{}} now={NOW} ready kd={kd ? SAMPLE_KD : null} act={SAMPLE_ACT} />);
}

describe("every layout", () => {
  for (const layout of LAYOUT_IDS) {
    it(`${layout}: draws for each rank, and before any data has arrived`, () => {
      for (const variant of VARIANTS) {
        const html = render(layout, { variant });
        expect(html).toContain(`data-layout="${layout}"`);
        const tier = tierName(sampleRank(NOW, variant).current?.tierId ?? 0);
        expect(html).toContain(`Valorant rank ${tier}`);
      }
      const loading = render(layout, { variant: null });
      expect(loading).toContain(`data-layout="${layout}"`);
      expect(loading).toContain("Valorant rank loading");
    });
  }
});

describe("the Act record and K/D tiles", () => {
  it("are drawn by the rich layouts and by no other", () => {
    for (const layout of LAYOUT_IDS) {
      const html = render(layout);
      expect(html.includes("1.81"), layout).toBe(isRichLayout(layout));
    }
  });

  it("go when K/D is switched off, and the rest of the row stays", () => {
    const show = "progress,last,rec,wr,streak";
    for (const layout of ["full", "fullstack", "compact"] as const) {
      const html = render(layout, { show });
      expect(html, layout).not.toContain("1.81");
      expect(html, layout).toContain("W / L");
    }
  });

  it("show a dash for the K/D while it is unknown", () => {
    expect(render("compact", { kd: false })).toContain("—");
  });

  it("carry fuller captions in Full than in Compact", () => {
    const full = render("full");
    const compact = render("compact");
    expect(full).toContain("Winrate");
    expect(full).toContain("this Act");
    expect(compact).toContain("WR");
    expect(compact).not.toContain("this Act");
  });
});

describe("Compact and Mini", () => {
  it("Compact is a row of three tiles under the rank, with a Competitive kicker and no foot", () => {
    const html = render("compact");
    expect(html).toContain("Competitive");
    expect(html).toContain("w__kicker--row");
    expect(html).toContain("w__stats");
    expect(html).not.toContain("w__foot");
    expect(html).not.toContain("Current rank");
  });

  it("Mini is the rank and a thin bar with its RR, and has no tiles at all", () => {
    const html = render("mini");
    expect(html).toContain("w__minirr");
    expect(html).not.toContain("w__stats");
    expect(html).not.toContain("w__foot");
  });

  it("the win-streak chip appears exactly when the player is on a streak of two or more", () => {
    const streak = currentStreak(sampleRank(NOW, "diamond").history);
    const on = streak.kind === "win" && streak.length >= 2;
    for (const layout of ["compact", "mini"] as const) {
      // `class="w__chip"` exactly: "w__chips" is the wrapper, which Compact also draws for the last game's RR.
      expect(render(layout).includes('class="w__chip"'), layout).toBe(on);
      expect(render(layout, { show: "progress,last,rec,wr,kd" }).includes('class="w__chip"'), layout).toBe(false);
    }
  });
});

describe("what the layouts carry", () => {
  it("the tier glow goes on exactly the layouts that say so", () => {
    for (const layout of LAYOUT_IDS) {
      expect(render(layout).includes("--w-tier-glow"), layout).toBe(hasLayoutGlow(layout));
    }
  });

  it("only Full has the Live kicker row and the Act label", () => {
    for (const layout of LAYOUT_IDS) {
      const html = render(layout);
      const isFull = layout === "full" || layout === "fullstack";
      expect(html.includes(SAMPLE_ACT.label), layout).toBe(isFull);
      expect(html.includes("Live · Ranked"), layout).toBe(isFull);
    }
  });
});
