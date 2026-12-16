import { site } from "@/lib/site";

// The company as structured data (WSD12, WSD28): its name, address, channel, mission, its platform and its partner.
// The same words as About, Home and the footer, from lib/site.ts.
export function OrgJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${site.url}/#organization`,
    name: site.company,
    url: site.url,
    logo: `${site.url}/brand/logo.webp`,
    sameAs: [site.channel.url],
    description: site.intro,
    slogan: site.mission,
    makesOffer: {
      "@type": "Offer",
      itemOffered: {
        "@type": "SoftwareApplication",
        name: site.platform,
        applicationCategory: "EngineeringApplication",
        description: `${site.platform}, ${site.platformLine}, in collaboration with ${site.partner}.`,
      },
    },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
