import { REPORTS } from "@/lib/brand";
import { readBugs } from "@/lib/bugs";
import { github } from "@/lib/github";

// The open reports of mistakes on the map. GitHub is the only list, and nothing is kept here.
export const dynamic = "force-static", revalidate = 120;
const ask = <T,>(path: string) => github<T>(path, { next: { revalidate } }, REPORTS);

export async function GET() {
  try {
    return Response.json(await readBugs(ask));
  } catch (e) {
    // While building, go on without them. Later, failing keeps the last good list.
    if (process.env.NEXT_PHASE !== "phase-production-build") throw e;
    console.warn("Built without the open reports:", e);
    return Response.json(null);
  }
}
