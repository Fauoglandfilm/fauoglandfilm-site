"use client";

import Link from "next/link";

import { useLocalizedValue } from "@/components/providers/site-preferences";

const emptyCopy = {
  no: { message: "Ingen artikler er publisert ennå. I mellomtiden kan du se prosjektene våre.", link: "Se porteføljen" },
  en: { message: "No articles have been published yet. In the meantime, explore our projects.", link: "View our portfolio" },
};

export function ArticlesEmptyState() {
  const copy = useLocalizedValue(emptyCopy);
  return (
    <div className="card-surface rounded-[1.8rem] p-6">
      <p className="body-copy text-[var(--muted-2)]">{copy.message}</p>
      <Link href="/case" className="mt-3 inline-block underline underline-offset-4">{copy.link}</Link>
    </div>
  );
}
