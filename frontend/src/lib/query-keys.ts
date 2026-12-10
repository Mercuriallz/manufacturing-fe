import type { QueryClient } from "@tanstack/react-query";

/**
 * Helper invalidasi per domain (FE spec §8). Query key milik Orval berupa path URL, jadi invalidasi memakai prefix path.
 * Setelah mutasi/transisi: detail, daftar, available-transitions, dan riwayat entitas ikut dimuat ulang.
 */
const prefix = (qc: QueryClient, ...paths: string[]) =>
  Promise.all(
    paths.map((p) =>
      qc.invalidateQueries({
        predicate: (q) => typeof q.queryKey[0] === "string" && (q.queryKey[0] as string).startsWith(p),
      }),
    ),
  );

export const invalidateResource = (qc: QueryClient, resource: string) =>
  prefix(qc, `/api/v1/${resource}`, "/api/v1/activity-logs");
export const invalidateTasks = (qc: QueryClient) => prefix(qc, "/api/v1/tasks", "/api/v1/activity-logs");
export const invalidateDocuments = (qc: QueryClient) => prefix(qc, "/api/v1/documents", "/api/v1/tasks");
export const invalidateUsers = (qc: QueryClient) => prefix(qc, "/api/v1/users", "/api/v1/roles", "/api/v1/activity-logs");
export const invalidateHolidays = (qc: QueryClient) => prefix(qc, "/api/v1/holidays", "/api/v1/activity-logs");
