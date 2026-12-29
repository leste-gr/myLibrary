import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_BOOK_COVER } from "./book-cover";

export type FeaturedCoverBook = { id: string; title: string; author: string; cover: string };
export const FEATURED_COVER_LIMIT = 3;

export function parseFeaturedCoverIds(values: FormDataEntryValue[]): string[] | null {
  if (values.length > FEATURED_COVER_LIMIT ||
      values.some(value => typeof value !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))) return null;
  const ids = (values as string[]).map(id => id.toLowerCase());
  return new Set(ids).size === ids.length ? ids : null;
}

type Relation<T> = T | T[] | null;
const first = <T,>(value: Relation<T>) => Array.isArray(value) ? value[0] : value;
type Row = {
  id: string; cover_url: string | null; cover_status: string;
  work: Relation<{ title: string; author: string }>;
  edition: Relation<{ cover_url: string | null }>;
};

// Scope all reads to the authenticated owner and collection. Paginate larger shelves.
export async function getFeaturedCoverBooks(supabase: SupabaseClient, collectionId: string, ownerId: string): Promise<FeaturedCoverBook[]> {
  const books: FeaturedCoverBook[] = [];
  for (let offset = 0; ; offset += 200) {
    const { data, error } = await supabase.from("copies")
      .select("id,cover_url,cover_status,work:works!inner(title,author),edition:editions(cover_url),collection:collections!inner(owner_id)")
      .eq("collection_id", collectionId).eq("collection.owner_id", ownerId).eq("published", true)
      .order("display_order", { ascending: true }).order("legacy_id", { ascending: true }).range(offset, offset + 199);
    if (error) throw new Error("Unable to load collection covers.", { cause: error });
    const rows = (data ?? []) as unknown as Row[];
    for (const row of rows) {
      const work = first(row.work), edition = first(row.edition);
      if (!work) continue;
      books.push({ id: row.id, title: work.title, author: work.author,
        cover: row.cover_status === "cover_not_found" ? DEFAULT_BOOK_COVER :
          row.cover_url?.trim() || edition?.cover_url?.trim() || DEFAULT_BOOK_COVER });
    }
    if (rows.length < 200) return books;
  }
}
