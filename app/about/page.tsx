import type { Metadata } from "next";
import { CTA } from "@/components/CTA";
import { PageHeader } from "@/components/Hero";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { page } from "@/lib/content";
import { site } from "@/lib/site";

const doc = page("about");

export const metadata: Metadata = { title: doc.front.title, description: doc.front.description, alternates: { canonical: "/about" } };

export default async function About() {
  return (
    <>
      <PageHeader eyebrow={doc.front.eyebrow} title={doc.front.headline ?? doc.front.title} lead={doc.front.lead} />
      <Section>
        <div className="max-w-3xl">
          <p className="text-xl leading-relaxed text-navy" data-intro>{site.intro}</p>
          <p className="mt-4 text-lg leading-relaxed text-muted">
            <span className="font-semibold text-slate">Our mission. </span>
            <span data-mission>{site.mission}</span>
          </p>
        </div>
        <div className="mt-10">
          <Mdx source={doc.body} />
        </div>
      </Section>
      <CTA title={doc.front.sections.cta?.title ?? "Request a demonstration"} lead={doc.front.sections.cta?.lead} />
    </>
  );
}
