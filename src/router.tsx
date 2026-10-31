import { QueryClient } from "@tanstack/react-query";
import { createRouter, createHashHistory } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = (desktop = false) => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    history: desktop ? createHashHistory() : undefined,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
