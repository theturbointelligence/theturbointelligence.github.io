import type { Article, Doc } from "@/lib/content";
import { LinkCard } from "./Card";

const KIND: Record<Article["kind"], string> = { article: "Article", "case-study": "Case study" };

/** Articles as cards, newest first (WSP6); nothing when there are none. */
export function ArticleList({ items }: { items: Doc<Article>[] }) {
  if (!items.length) return null;
  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" data-articles={items.length}>
      {items.map((a) => (
        <LinkCard key={a.slug} href={`/insights/articles/${a.slug}`} eyebrow={`${KIND[a.front.kind]} · ${a.front.date}`} title={a.front.title}>
          {a.front.summary}
        </LinkCard>
      ))}
    </div>
  );
}
