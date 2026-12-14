import type { Reading, ReadingsRepository } from "./repository.ts";

type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

const ReadingNotFound = {
  kind: "notFound",
  code: "READING_NOT_FOUND",
  message: "No readings found",
} as const;

export type ReadingsService = ReturnType<typeof createReadingsService>;

export function createReadingsService(repository: ReadingsRepository) {
  return {
    getLatest(): Result<Reading, typeof ReadingNotFound> {
      const reading = repository.findLatest();
      if (reading === undefined) return { ok: false, error: ReadingNotFound };
      return { ok: true, value: reading };
    },
    getByRange(from: number, to: number) {
      return repository.findByRange(from, to);
    },
  };
}
