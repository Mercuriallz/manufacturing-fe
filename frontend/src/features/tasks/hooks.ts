"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTasksAvailableTransitions, useTasksGet, useTasksTransition } from "@/lib/api/generated/endpoints/tasks/tasks";
import { invalidateTasks } from "@/lib/query-keys";

export function useTaskDetail(id: string) {
  const qc = useQueryClient();
  const detail = useTasksGet(id);
  const transitions = useTasksAvailableTransitions(id);
  const run = useTasksTransition();
  return {
    detail,
    task: detail.data?.data,
    transitions: transitions.data?.data,
    transitionsLoading: transitions.isPending,
    runTransition: async (action: string, note?: string) => {
      const r = await run.mutateAsync({ id, data: { action, note: note || undefined } });
      await invalidateTasks(qc);
      return r;
    },
  };
}
