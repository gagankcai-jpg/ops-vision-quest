import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { RouteError } from "@/components/RouteError";

const failingPage = () =>
  render(
    <RouterProvider
      router={createMemoryRouter([
        { path: "/", errorElement: <RouteError />, lazy: () => Promise.reject(new TypeError("Failed to fetch dynamically imported module")) },
      ])}
    />,
  );

beforeEach(() => {
  sessionStorage.clear();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

it("reloads once, then shows a plain message instead of the technical error", async () => {
  const first = failingPage();
  await vi.waitFor(() => expect(sessionStorage.getItem("ait-reloaded-for")).toContain(window.location.href));
  expect(screen.queryByRole("heading")).toBeNull();
  first.unmount();

  failingPage();
  expect(await screen.findByRole("heading")).toHaveTextContent("This page didn't load");
  expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/dynamically imported|Unexpected/);
});
