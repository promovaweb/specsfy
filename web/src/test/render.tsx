/** Test helper: renders a route of the panel against the in-memory mock. */
import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { createQueryClient, Providers, screenRoutes } from "@/App";
import { installMockFetch } from "@/api/mock/fetch";
import type { MockServer } from "@/api/mock/server";

export function renderRoute(path: string, server?: MockServer) {
  const mock = installMockFetch(server);
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false, staleTime: Infinity } });
  const router = createMemoryRouter([{ path: "/", children: screenRoutes }], { initialEntries: [path] });
  const view = render(
    <Providers client={client}>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { ...view, mock, router, client };
}
