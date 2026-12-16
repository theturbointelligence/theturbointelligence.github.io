import type { Metadata } from "next";
import { CTA } from "@/components/CTA";
import { PageHeader } from "@/components/Hero";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { page } from "@/lib/content";

const doc = page("about");

export const metadata: Metadata = { title: doc.front.title, description: doc.front.description };

export default async function About() {
  return (
    <>
      <PageHeader eyebrow={doc.front.eyebrow} title={doc.front.headline ?? doc.front.title} lead={doc.front.lead} />
      <Section>
        <Mdx source={doc.body} />
      </Section>
      <CTA title={doc.front.sections.cta?.title ?? "Request a demonstration"} lead={doc.front.sections.cta?.lead} />
    </>
  );
}
