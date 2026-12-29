import type { Open } from "./claims.ts";
import { withoutCountry } from "./countries.ts";
import { invitedTo, markLink } from "./invite.ts";
import { type Kind, KINDS } from "./report.ts";

/** An open report of a mistake on the map. Whatever people typed freely stays on GitHub, so nobody can put words on this site. */
export type Bug = { number: number; url: string; by: string; since: string; /** Who is fixing it. */ fixer: string | null; kind: Kind | null; /** The place as typed, for one that the map doesn't have. */ said: string | null; /** The spot on this site, such as /boston?at=…, rebuilt from the report's numbers. */ see: string | null };
export type Reported = Open & { assignee?: { login: string } | null };

/** What someone answered to one of the form's questions. */
const said = (body: string | null, title: string) => body?.replaceAll("\r", "").split(`### ${title}\n`)[1]?.split("\n### ")[0].trim();
/** A link to a spot on the map, without its address, or null for anything else. A room that somebody left in it goes away. */
export function spotIn(link: string | undefined): string | null {
  let url: URL;
  try { url = new URL(link ?? ""); } catch { return null; }
  const to = /^\/[a-z][a-z0-9-]{2,60}$/.test(url.pathname) ? invitedTo(url.search) : null;
  return to?.mark ? markLink(url.pathname, to, to.mark) : to ? `${url.pathname}?${url.search.match(/at=[-0-9.,]+/)?.[0] ?? ""}` : null;
}
export function bugFrom(o: Reported): Bug {
  const place = said(o.body, "Which city or park?")?.replace(/\s+/g, " "), about = said(o.body, "What is it about?");
  return {
    number: o.number, url: o.html_url, by: o.user?.login ?? "ghost", since: o.created_at, fixer: o.assignee?.login ?? null,
    kind: (Object.keys(KINDS) as Kind[]).find((k) => KINDS[k] === about) ?? null,
    said: place && /^[\p{L}\p{M}][\p{L}\p{M}\p{N} ,.'’()-]{1,59}$/u.test(place) ? withoutCountry(place) : null,
    see: spotIn(said(o.body, "Link to the spot")),
  };
}
/** Every open report, free ones first and then the newest. */
export async function readBugs(ask: <T>(path: string) => Promise<T>): Promise<Bug[]> {
  const seen = new Map<number, Reported>();
  for (let page = 1; page <= 20; page++) {
    const some = await ask<Reported[]>(`issues?state=open&labels=map-bug&per_page=100&page=${page}`);
    for (const o of some) if (!o.pull_request) seen.set(o.number, o);
    if (some.length < 100) break;
  }
  return [...seen.values()].map(bugFrom).sort((a, b) => Number(a.fixer !== null) - Number(b.fixer !== null) || b.number - a.number);
}
