"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { fullName, type Listed, placeIn, plain, REPORTS } from "@/lib/brand";
import type { Bug } from "@/lib/bugs";
import { localeOf, pathOf } from "@/lib/language";
import { EACH, pagesIn } from "@/lib/paging";
import { takePrompt } from "@/lib/report";
import { Footer, Header } from "./header";
import { Pages } from "./pages";
import { useText } from "./text";

const BUTTON = "flex min-h-11 items-center justify-center rounded-lg px-4 text-center text-base font-semibold";
/** Every open report of a mistake, each with a way to see it and a prompt to fix it. */
export function Bugs({ places }: { places: Listed[] }) {
  const { t, language } = useText(), [bugs, setBugs] = useState<Bug[] | null>(), [asked, setAsked] = useState(""), [free, setFree] = useState(false), [page, setPage] = useState(0), [copied, setCopied] = useState<{ number: number; done: boolean } | null>(null), top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let here = true;
    fetch("/api/bugs").then((r): Promise<Bug[] | null> | null => (r.ok ? r.json() : null)).catch(() => null).then((b) => { if (here) setBugs(b); });
    return () => { here = false; };
  }, []);
  const known = useMemo(() => new Map(places.map((p) => [pathOf(p.id), p])), [places]);
  const rows = (bugs ?? []).map((b) => { const p = known.get(b.see?.split("?")[0] ?? ""); return { ...b, see: p ? b.see : null, english: p ? fullName(p) : b.said, place: p ? fullName(placeIn(p, language)) : b.said }; });
  const q = plain(asked), found = rows.filter((b) => (!free || !b.fixer) && (!q || plain(`${b.place ?? ""} ${b.english ?? ""}`).includes(q))), shown = found.slice(page * EACH, (page + 1) * EACH);
  const day = new Intl.DateTimeFormat(localeOf(language), { month: "short", day: "numeric" });
  const copy = async (b: (typeof rows)[number]) => { try { await navigator.clipboard.writeText(takePrompt(b)); setCopied({ number: b.number, done: true }); } catch { setCopied({ number: b.number, done: false }); } };
  return (
    <>
      <Header />
      <main className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-6 px-5 py-10 text-lg sm:py-14">
        <div className="grid gap-4">
          <h1 className="text-[clamp(2.75rem,6vw,4.25rem)] leading-none">{t("fix")}</h1>
          <p className="text-xl">{t("fix.about")}</p>
          <p>{t("fix.report")} <Link href="/explore" className="font-medium text-link underline">{t("fix.look")}</Link></p>
        </div>
        <div ref={top} className="flex scroll-mt-4 flex-wrap gap-2">
          <input type="search" value={asked} onChange={(e) => { setAsked(e.target.value); setPage(0); }} placeholder={t("fix.find")} aria-label={t("fix.find")} autoComplete="off" className="ph-no-capture h-12 min-w-0 flex-1 basis-52 rounded-lg border border-line bg-page px-4 text-base placeholder:text-muted" />
          <button aria-pressed={free} onClick={() => { setFree(!free); setPage(0); }} className={`min-h-12 rounded-lg border px-4 text-base font-semibold ${free ? "border-[#f3c56b] bg-[#f3c56b] text-black" : "border-line hover:bg-surface"}`}>{t("fix.free")}</button>
        </div>
        {bugs === undefined ? <p role="status">{t("fix.loading")}</p> : bugs === null ? <p role="alert">{t("fix.failed")} <a href={`${REPORTS}/issues`} target="_blank" rel="noopener noreferrer" className="font-medium text-link underline">{t("fix.github")}</a></p> : !shown.length ? <p role="status">{t(bugs.length ? "fix.nothing" : "fix.none")}</p> : null}
        <ol className="grid gap-3">
          {shown.map((b) => (
            <li key={b.number} className="ph-no-capture grid gap-3 rounded-xl border border-line p-4">
              <div>
                <h2 className="font-sans text-xl leading-tight font-semibold wrap-anywhere">{b.place ?? t("fix.somewhere")}</h2>
                <p className="mt-1 text-base text-muted wrap-anywhere">{b.kind ? `${t(`report.kind.${b.kind}`)} · ` : ""}#{b.number} · {t("fix.by", { user: b.by })} · {day.format(new Date(b.since))}</p>
                <p className="mt-1 text-base font-semibold">{b.fixer ? t("fix.taken", { user: b.fixer }) : t("fix.open")}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {b.see && <a href={b.see} className={`${BUTTON} bg-[#f3c56b] text-black hover:brightness-105`}>{t("fix.see")}</a>}
                {!b.fixer && <button onClick={() => void copy(b)} className={`${BUTTON} bg-ink text-page hover:opacity-85`}><span aria-live="polite">{t(copied?.number !== b.number ? "fix.copy" : copied.done ? "copy.done" : "copy.failed")}</span></button>}
                <a href={b.url} target="_blank" rel="noopener noreferrer" className={`${BUTTON} border border-line hover:bg-surface`}>{t("fix.github")}</a>
              </div>
              {copied?.number === b.number && !copied.done && <textarea readOnly value={takePrompt(b)} rows={6} onFocus={(e) => e.currentTarget.select()} className="w-full rounded-lg border border-line bg-page p-2 font-mono text-[13px]" />}
            </li>
          ))}
        </ol>
        <Pages page={page} count={pagesIn(found.length)} onPage={(to) => { setPage(to); top.current?.scrollIntoView(); }} />
        <Footer />
      </main>
    </>
  );
}
