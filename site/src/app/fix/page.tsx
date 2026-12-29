import type { Metadata } from "next";
import { Bugs } from "@/components/bugs";
import { NAME, ON_X } from "@/lib/brand";
import { allPlaces } from "@/lib/places";

const title = "Things to fix", description = "Mistakes that people found on the map. Pick one and fix it with your coding agent.", images = ["/opengraph-image.jpg"];
export const metadata: Metadata = { title, description, alternates: { canonical: "/fix" }, openGraph: { title: `${NAME}: ${title}`, description, url: "/fix", siteName: NAME, type: "website", images }, twitter: { ...ON_X, title: `${NAME}: ${title}`, description, images } };

export default async function Fix() {
  return <Bugs places={(await allPlaces()).map(({ id, name, region, country, names, kind, center, picture, added }) => ({ id, name, region, country, names, kind, center, picture, added, buildings: null, edits: 0 }))} />;
}
