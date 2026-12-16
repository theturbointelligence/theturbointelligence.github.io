import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { PageHeader } from "@/components/Hero";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { page } from "@/lib/content";
import { services } from "@/lib/services";
import { site } from "@/lib/site";

const doc = page("contact");

export const metadata: Metadata = { title: doc.front.title, description: doc.front.description, alternates: { canonical: "/contact" } };

// The demo request (WSD10, WSD16): the form, with no email address on the page.
export default async function Contact() {
  return (
    <>
      <PageHeader eyebrow={doc.front.eyebrow} title={doc.front.headline ?? doc.front.title} lead={doc.front.lead} />
      <Section>
        <ContactForm formspreeId={services.formspree} config={services.firebase} appCheckKey={services.appCheckKey} channel={site.channel.url} />
        {doc.body.trim() && (
          <div className="mt-10">
            <Mdx source={doc.body} />
          </div>
        )}
      </Section>
    </>
  );
}
