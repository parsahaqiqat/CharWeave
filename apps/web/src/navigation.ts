import { createRootRoute } from "@tanstack/react-router";
import { priorities, statuses } from "@charweave/contracts";
import type { Priority, Status } from "@charweave/contracts";

export type Search = {
  workspace?: string;
  project?: string;
  section?: "admin";
  view?: "list";
  issue?: string;
  q?: string;
  status?: Status;
  priority?: Priority;
  sort?: "oldest";
};

const id = (value: unknown) =>
  typeof value === "string" && /^[0-9a-f-]{36}$/.test(value)
    ? value
    : undefined;
export const rootRoute = createRootRoute({
  validateSearch(search: Record<string, unknown>): Search {
    return {
      workspace: id(search.workspace),
      project: id(search.project),
      issue: id(search.issue),
      section: search.section === "admin" ? "admin" : undefined,
      view: search.view === "list" ? "list" : undefined,
      q:
        typeof search.q === "string"
          ? search.q.slice(0, 120) || undefined
          : undefined,
      status: statuses.find((value) => value === search.status),
      priority: priorities.find((value) => value === search.priority),
      sort: search.sort === "oldest" ? "oldest" : undefined,
    };
  },
});
