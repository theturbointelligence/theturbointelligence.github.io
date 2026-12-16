import type { Metadata } from "next";
import { PageHeader } from "@/components/Hero";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { page } from "@/lib/content";

const doc = page("articles");

export const metadata: Metadata = { title: doc.front.title, description: doc.front.description, alternates: { canonical: "/insights/articles" } };

// Articles and case studies (WSP6), each tied to its video, products and solutions.
export default async function Articles() {
  return (
    <>
      <PageHeader eyebrow={doc.front.eyebrow} title={doc.front.headline ?? doc.front.title} lead={doc.front.lead} />
      <Section>
        <Mdx source={doc.body} />
      </Section>
    </>
  );
}
