import { useEffect } from "react";
import { Outlet, ScrollRestoration } from "react-router-dom";
import type { RouteRecord } from "vite-react-ssg";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import MarketPage from "./pages/MarketPage";
import AboutPage from "./pages/AboutPage";
import NotFound from "./pages/NotFound";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { RouteError } from "./components/RouteError";

const queryClient = new QueryClient();

// Root layout — hosts the app-wide providers and renders the matched route via <Outlet />.
// (Previously these wrapped <BrowserRouter> in a single App component; with vite-react-ssg
// the router is created from the `routes` array below, so providers live in a layout route.)
function RootLayout() {
  // Tells index.css that React is running, so its fallback for hidden sections stays off.
  useEffect(() => {
    document.documentElement.dataset.ready = "";
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          {/* Scroll to top on navigation; restores position on back/forward */}
          <ScrollRestoration />
          <Outlet />
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

// Route-level lazy() (React Router data-router form) — resolved BEFORE render during SSG,
// so these pages prerender with real content instead of a Suspense fallback. Still code-split.
const loadIndex = async () => ({ Component: (await import("./pages/Index")).default });

export const routes: RouteRecord[] = [
  {
    path: "/",
    element: <RootLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, lazy: loadIndex },
      // WordPress sends app/overview/index.html for the homepage, so `npm run build` replaces that
      // file with a copy of the "/" page. /overview itself redirects to the homepage.
      { path: "overview", lazy: loadIndex },
      { path: "market/:slug", element: <MarketPage /> },
      { path: "about", element: <AboutPage /> },
      {
        path: "vendor/:categorySlug/:vendorSlug",
        lazy: async () => ({ Component: (await import("./pages/VendorDetailPage")).default }),
      },
      {
        path: "pricing",
        lazy: async () => ({ Component: (await import("./pages/PricingPage")).default }),
      },
      {
        path: "how-we-rank",
        lazy: async () => ({ Component: (await import("./pages/HowWeRankPage")).default }),
      },
      {
        path: "advisory",
        lazy: async () => ({ Component: (await import("./pages/AdvisoryPage")).default }),
      },
      {
        path: "advisory/sample",
        lazy: async () => ({ Component: (await import("./pages/AdvisorySamplePage")).default }),
      },
      {
        path: "signals",
        lazy: async () => ({ Component: (await import("./pages/SignalsPage")).default }),
      },
      {
        path: "compare",
        lazy: async () => ({ Component: (await import("./pages/ComparisonPage")).default }),
      },
      {
        path: "compare/:pair",
        lazy: async () => ({ Component: (await import("./pages/ComparePairPage")).default }),
      },
      { path: "*", element: <NotFound /> },
    ],
  },
];
