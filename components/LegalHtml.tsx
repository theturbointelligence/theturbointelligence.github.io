/** The uploader's legal text, carried as written from the pages Google reviewed (WSD17). */
export function LegalHtml({ html }: { html: string }) {
  return <div className="legal prose-site" dangerouslySetInnerHTML={{ __html: html }} />;
}
