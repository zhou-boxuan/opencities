"use client";
import { useState } from "react";
import { SITE } from "@/lib/brand";
import { fixPrompt, formLink, type Kind, KINDS, type Report } from "@/lib/report";
import { useText } from "./text";

/** What someone does with a problem they pointed at: report it on GitHub, or fix it with their coding agent. Nothing is sent from here. */
export function ReportCard({ found, onPhoto, onClose }: { found: Omit<Report, "kind">; onPhoto: () => void; onClose: () => void }) {
  const { t } = useText(), [kind, setKind] = useState<Kind | null>(found.id ? "building" : null), [copied, setCopied] = useState<"" | "done" | "failed">("");
  const report = kind && { ...found, kind };
  const copy = async () => { if (!report) return; try { await navigator.clipboard.writeText(fixPrompt(report)); setCopied("done"); } catch { setCopied("failed"); } };
  const main = "flex min-h-12 items-center justify-center rounded-lg px-3 text-center font-semibold";
  return (
    <section aria-label={t("report")} className="ph-no-capture absolute inset-x-3 bottom-12 z-40 ml-auto max-h-[calc(100%-5rem)] max-w-md overflow-y-auto rounded-xl bg-white p-4 text-start text-base text-black shadow-2xl">
      <button onClick={onClose} aria-label={t("walk.close")} className="absolute top-1 right-1 grid size-11 place-items-center rounded-lg hover:bg-black/6"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button>
      <h2 className="pe-10 text-xl leading-tight font-bold">{found.name ?? t("report.here")}</h2>
      <p className="mt-0.5 text-[15px] text-black/70">{found.place} · {t("report.move")}</p>
      <p id="report-kind" className="mt-3 font-semibold">{t("report.kind")}</p>
      <div role="group" aria-labelledby="report-kind" className="mt-1.5 grid grid-cols-2 gap-2">
        {(Object.keys(KINDS) as Kind[]).map((k) => <button key={k} aria-pressed={k === kind} onClick={() => { setKind(k); setCopied(""); }} className={`min-h-11 rounded-lg px-2 text-[15px] leading-tight font-medium ${k === kind ? "bg-[#f3c56b]" : "bg-black/6 hover:bg-black/12"}`}>{t(`report.kind.${k}`)}</button>)}
      </div>
      {report && <>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <a href={formLink(report)} target="_blank" rel="noopener noreferrer" className={`${main} bg-[#0b5cad] text-white hover:brightness-110`}>{t("report.send")}</a>
          <button onClick={() => void copy()} className={`${main} bg-black text-white hover:bg-black/80`}><span aria-live="polite">{t(copied === "done" ? "copy.done" : copied === "failed" ? "copy.failed" : "report.fix")}</span></button>
        </div>
        {copied === "failed" && <textarea readOnly value={fixPrompt(report)} rows={6} onFocus={(e) => e.currentTarget.select()} className="mt-2 w-full rounded-lg border border-black/25 p-2 font-mono text-[13px]" />}
        <p className="mt-2 text-[14px] leading-snug text-black/70">{t("report.note")} <button onClick={onPhoto} className="font-medium text-[#0b5cad] underline">{t("report.photo")}</button></p>
        <a href={report.link.replace(SITE, "")} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center text-[14px] font-medium text-[#0b5cad] underline">{t("report.see")}</a>
        <a href="/fix" target="_blank" className="ms-4 inline-flex min-h-11 items-center text-[14px] font-medium text-[#0b5cad] underline">{t("fix")}</a>
      </>}
    </section>
  );
}
