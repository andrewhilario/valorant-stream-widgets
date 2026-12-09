import Link from "next/link";
import { pageList } from "@/config/pages";
import { feedback, frills, maker, pro, riotDisclaimer, site } from "@/config/site";
import { SupportLink } from "../sections/SupportLink";
import { FeedbackLink } from "./FeedbackLink";
import { ProLink } from "./ProLink";

function Sep() {
  return (
    <span className="foot__sep" aria-hidden="true">
      ·
    </span>
  );
}

/** Ft2: one line, hairline above. Also the site's plain-HTML map of every tool, for people and crawlers alike. */
export function Footer() {
  return (
    <footer className="foot">
      <p className="foot__line">
        <span className="foot__brand">{site.name}</span>
        <Sep />
        <span>Free, no account</span>
        {pageList.map((page) => (
          <span key={page.id} className="foot__item">
            <Sep />
            <Link className="textlink" href={page.path}>
              {page.navLabel}
            </Link>
          </span>
        ))}
        <Sep />
        <SupportLink variant="link" />
        {pro.interestUrl && (
          <>
            <Sep />
            <ProLink variant="link" where="footer" />
          </>
        )}
        {feedback.url && (
          <>
            <Sep />
            <FeedbackLink />
          </>
        )}
        <Sep />
        <span>
          Also by us:{" "}
          <a className="textlink" href={frills.url}>
            {frills.name}
          </a>
          , {frills.blurb}
        </span>
        <Sep />
        <span>
          Developed by {maker.name} ·{" "}
          <a className="textlink" href={maker.tiktok} rel="noopener me" target="_blank">
            TikTok
          </a>
        </span>
        <Sep />
        <span>© {new Date().getFullYear()}</span>
      </p>
      {/* Riot's required wording, then the trademark line. See config/site.ts. */}
      <p className="foot__legal">
        {riotDisclaimer} Valorant and Riot Games are trademarks of Riot Games, Inc.
      </p>
    </footer>
  );
}
