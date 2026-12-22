import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches inner pages and builds links under a repository sub-path", () => {
    const router = createRouter({
      routeTree,
      basepath: "/kestrel-stays/",
      history: createMemoryHistory({ initialEntries: ["/kestrel-stays/dashboard"] }),
      context: { queryClient: new QueryClient() },
    });
    const location = router.parseLocation(router.history.location);
    expect(router.matchRoutes(location.pathname).at(-1)?.routeId).toBe("/dashboard");
    expect(router.buildLocation({ to: "/dashboard" }).publicHref).toBe("/kestrel-stays/dashboard");
    expect(
      router.matchRoutes("/hotels/meridian-house-bloomsbury").at(-1)?.routeId,
    ).toBe("/hotels/$hotelId");
  });

  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
