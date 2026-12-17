import type { Metadata } from "next";
import { PageHeader } from "@/components/Hero";
import { SearchResults } from "@/components/SearchResults";
import { Section } from "@/components/Section";

// Site search (the owner, 2026-12-16; lib/search.ts). Static, as every page is: the results are made in the browser.
export const metadata: Metadata = {
  title: "Search",
  description: "Search the site's pages, articles and videos, their transcripts included.",
  alternates: { canonical: "/search" },
};

export default function Search() {
  return (
    <>
      <PageHeader eyebrow="Search" title="Search the site" lead="Pages, articles and videos, with the videos' transcripts." />
      <Section>
        <SearchResults />
      </Section>
    </>
  );
}
