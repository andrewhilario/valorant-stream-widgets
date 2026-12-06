import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { pages } from "@/config/pages";
import { getWidget } from "@/widgets/registry";
import RetiredMasteryOverlay, { metadata } from "./page";

// Old OBS links to the retired Agent Mastery overlay must say so, not 404 into a blank source.

describe("retired Mastery overlay", () => {
  it("is no longer a registered widget, so only this static route answers /w/valorant-mastery", () => {
    expect(getWidget("valorant-mastery")).toBeUndefined();
  });

  it("says it was retired and points at the Mastery calculator", () => {
    const html = renderToStaticMarkup(<RetiredMasteryOverlay />);
    expect(html).toContain("This overlay was retired");
    expect(html).toContain(`${pages.mastery.path}"`);
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("stays out of search results", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
