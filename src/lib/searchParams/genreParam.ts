export const GENRES = [
  "Any",
  "Unspecified",
  "Video Game",
  "Anime",
  "Rock",
  "Pop",
  "Other",
  "Novelty",
  "Hip Hop",
  "Electronic",
  "Metal",
  "Classical",
  "Folk",
  "Jazz",
] as const;
export type Genre = (typeof GENRES)[number];

export const DEFAULT_GENRE: Genre = "Any";

export const GENRE_ID_MAP = {
  Any: undefined,
  Unspecified: 1,
  "Video Game": 2,
  Anime: 3,
  Rock: 4,
  Pop: 5,
  Other: 6,
  Novelty: 7,
  "Hip Hop": 9,
  Electronic: 10,
  Metal: 11,
  Classical: 12,
  Folk: 13,
  Jazz: 14,
} as const satisfies Record<Genre, number | undefined>;

export const GENRE_COLOR_MAP = {
  Any: "hsl(0, 0%, 65%)",
  Unspecified: "hsl(0, 0%, 42%)",
  "Video Game": "hsl(212, 80%, 54%)",
  Anime: "hsl(336, 80%, 60%)",
  Rock: "hsl(0, 80%, 52%)",
  Pop: "hsl(305, 80%, 56%)",
  Other: "hsl(268, 80%, 56%)",
  Novelty: "hsl(54, 80%, 54%)",
  "Hip Hop": "hsl(34, 80%, 54%)",
  Electronic: "hsl(182, 80%, 48%)",
  Metal: "hsl(16, 80%, 36%)",
  Classical: "hsl(240, 80%, 58%)",
  Folk: "hsl(92, 80%, 46%)",
  Jazz: "hsl(146, 80%, 44%)",
} as const satisfies Record<Genre, string>;

export function parseGenreParam(param?: string | null): Genre {
  if (param && GENRES.includes(param as Genre)) {
    return param as Genre;
  }

  return DEFAULT_GENRE;
}
