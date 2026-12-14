import { StrictMode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import superjson from "superjson";
import { createRoot } from "react-dom/client";
import Home from "./Home";
import BusinessPwaInstallBanner from "./components/BusinessPwaInstallBanner";
import { trpc } from "./lib/trpc";
import { getAuthSessionToken } from "./lib/auth-session";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false },
    mutations: { retry: false },
  },
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      fetch(url, options) {
        const requestUrl = typeof url === "string"
          ? new URL(url, window.location.origin)
          : url instanceof URL
            ? url
            : new URL(url.url, window.location.origin);
        const headers = new Headers(options?.headers);
        if (requestUrl.origin === window.location.origin) {
          const token = getAuthSessionToken();
          if (token && !headers.has("authorization")) headers.set("authorization", `Bearer ${token}`);
        }
        return fetch(url, { ...options, headers, credentials: "include" });
      },
    }),
  ],
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <trpc.Provider client={trpcClient} queryClient={queryClient}>
        <Home />
        <BusinessPwaInstallBanner />
      </trpc.Provider>
    </QueryClientProvider>
  </StrictMode>,
);
