import type { Metadata } from "next";
import { pages } from "@/config/pages";
import { site } from "@/config/site";
import "./retired.css";

// The Agent Mastery overlay was retired (HenrikDev's Mastery endpoint gives Act and Lifetime Levels but not Mastery Points, so an
// overlay couldn't track progress). Streamers still have /w/valorant-mastery?... as a Browser Source in OBS, and a 404 there is
// just a blank source with no explanation. This static route wins over the dynamic /w/[widget] one, so those links show a short
// notice instead. It reads nothing from the link: not the query string, and never the #fragment where a key may be.

export const metadata: Metadata = {
  title: "Mastery overlay retired",
  robots: { index: false, follow: false },
};

export default function RetiredMasteryOverlay() {
  const calculator = `${site.url}${pages.mastery.path}`;
  return (
    <main className="retired" role="status">
      <p className="retired-title">This overlay was retired</p>
      <p className="retired-body">The Agent Mastery overlay is gone, so you can remove this Browser Source from OBS.</p>
      <p className="retired-body">
        The Mastery calculator is still free:{" "}
        <a className="retired-link" href={calculator} target="_blank" rel="noopener noreferrer">
          {new URL(calculator).host}
          {pages.mastery.path}
        </a>
      </p>
    </main>
  );
}
