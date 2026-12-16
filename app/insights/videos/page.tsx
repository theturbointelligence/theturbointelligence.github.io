import type { Metadata } from "next";
import { PageHeader } from "@/components/Hero";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { page } from "@/lib/content";

const doc = page("videos");

export const metadata: Metadata = { title: doc.front.title, description: doc.front.description };

// The video library (WSD9): filled from the channel's feed at build in WSP3.
export default async function Videos() {
  return (
    <>
      <PageHeader eyebrow={doc.front.eyebrow} title={doc.front.headline ?? doc.front.title} lead={doc.front.lead} />
      <Section>
        <Mdx source={doc.body} />
      </Section>
    </>
  );
}
