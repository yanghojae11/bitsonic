// src/components/ArticleList.tsx
import Link from "next/link";
import { mockArticles } from "@/lib/mockArticles"; // alias(@) 가 없다면 ../../lib/mockArticles 로 바꿔주세요

export default function ArticleList() {
  return (
    <section className="grid gap-6">
      {mockArticles.map((a) => (
        <article
          key={a.id}
          className="p-4 border rounded shadow-sm hover:shadow-md transition"
        >
          <h2 className="text-lg font-bold leading-snug">
            <Link href={`/article/${a.slug}`} className="hover:underline">
              {a.title}
            </Link>
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            {a.date} · {a.reporter} 기자
          </p>
        </article>
      ))}
    </section>
  );
}
