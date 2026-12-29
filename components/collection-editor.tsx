"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { updateCollection } from "@/app/collections/actions";
import { useTranslations } from "@/components/language-provider";
import { BookCoverImage } from "@/components/book-cover-image";
import { FEATURED_COVER_LIMIT, type FeaturedCoverBook } from "@/lib/collection-featured-covers";

export function CollectionEditor({ slug, name: initialName, description: initialDescription, books, featuredCoverIds }: {
  slug: string; name: string; description: string | null; books: FeaturedCoverBook[]; featuredCoverIds: string[];
}) {
  const t = useTranslations();
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription ?? "");
  const [selected, setSelected] = useState(() => featuredCoverIds.filter(id => books.some(book => book.id === id)));
  const [search, setSearch] = useState("");
  const [state, action, pending] = useActionState(updateCollection.bind(null, slug), { error: "" });
  const featured = selected.flatMap(id => books.filter(book => book.id === id));
  const preview = [...featured, ...books.filter(book => !selected.includes(book.id))].slice(0, FEATURED_COVER_LIMIT);
  const query = search.trim().toLocaleLowerCase();
  const matching = books.filter(book => (book.title + " " + book.author).toLocaleLowerCase().includes(query));
  const toggle = (id: string) => setSelected(ids => ids.includes(id) ? ids.filter(item => item !== id) :
    ids.length < FEATURED_COVER_LIMIT ? [...ids, id] : ids);
  return <form action={action} className="collection-editor shelfie-form">
    <label htmlFor="collection-name">{t("Collection name")}</label>
    <input id="collection-name" name="name" required maxLength={120} value={name} onChange={event => setName(event.target.value)} disabled={pending} />
    <label htmlFor="collection-description">{t("Description (optional)")}</label>
    <textarea id="collection-description" name="description" rows={5} maxLength={1000} value={description} onChange={event => setDescription(event.target.value)} disabled={pending} />
    <fieldset className="featured-cover-picker" disabled={pending}>
      <legend>{t("Featured collection covers")}</legend>
      <p>{t("Choose up to three books in the order you want their covers to appear. Empty spots use the automatic covers.")}</p>
      <div className="collection-preview featured-cover-preview" aria-label={t("Collection card preview")}>
        {Array.from({ length: FEATURED_COVER_LIMIT }, (_, index) => {
          const book = preview[index];
          return book ? <BookCoverImage key={book.id} src={book.cover} alt={book.title} fallbackAlt={book.title} width={112} height={164} /> :
            <span className="preview-placeholder" key={index}>Shelfie Street</span>;
        })}
      </div>
      {selected.map(id => <input type="hidden" name="featuredCoverId" value={id} key={id} />)}
      <div className="featured-cover-toolbar">
        <p role="status">{t("{0} of 3 covers selected", [selected.length])}</p>
        <button type="button" className="secondary-button" disabled={!selected.length} onClick={() => setSelected([])}>{t("Use automatic covers")}</button>
      </div>
      {!!featured.length && <ol className="featured-cover-selection">{featured.map((book, index) => <li key={book.id}>
        <span>{book.title}</span><button type="button" className="secondary-button" disabled={index === 0} onClick={() => setSelected(ids => {
          const next = [...ids]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; return next;
        })} aria-label={t("Move {0} earlier", [book.title])}>↑</button>
        <button type="button" className="secondary-button" onClick={() => toggle(book.id)} aria-label={t("Remove {0} from featured covers", [book.title])}>×</button>
      </li>)}</ol>}
      <label htmlFor="featured-cover-search">{t("Find books for featured covers")}</label>
      <input id="featured-cover-search" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={t("Search title or author")} />
      <div className="featured-cover-options" role="group" aria-label={t("Choose featured covers")}>
        {matching.map(book => {
          const index = selected.indexOf(book.id);
          return <button key={book.id} type="button" className="featured-cover-option" aria-pressed={index >= 0}
            disabled={index < 0 && selected.length === FEATURED_COVER_LIMIT} onClick={() => toggle(book.id)} aria-label={book.title + " — " + book.author}>
            <BookCoverImage src={book.cover} alt="" fallbackAlt="" width={64} height={92} loading="lazy" />
            <span><strong>{book.title}</strong><small>{book.author}</small></span>
            {index >= 0 && <span className="featured-cover-number" aria-hidden="true">{index + 1}</span>}
          </button>;
        })}
        {!matching.length && <p>{t("No matching books.")}</p>}
      </div>
    </fieldset>
    {state.error && <p className="form-error" role="alert">{t(state.error)}</p>}
    <div className="collection-editor-actions"><button className="primary-button" type="submit" disabled={pending}>{pending ? t("Saving…") : t("Save changes")}</button>
      <Link className="secondary-button" href={`/collections/${slug}`}>{t("Cancel")}</Link></div>
  </form>;
}
