import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { AppearanceProvider } from "@/lib/appearance";
import { AuthProvider } from "@/hooks/useAuth";
import { Toaster } from "@/components/ui/sonner";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: import("@tanstack/react-router").ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "XOVA AI | Your Intelligent AI Workspace" },
      {
        name: "description",
        content:
          "XOVA AI is an intelligent AI workspace for chat, web research, file and image understanding, and AI image generation. Use XOVA AI in Arabic or English.",
      },
      {
        name: "keywords",
        content:
          "XOVA AI, Xova, AI assistant, intelligent workspace, Arabic AI, AI chat, AI research",
      },
      { name: "application-name", content: "XOVA AI" },
      { name: "author", content: "XOVA AI" },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { property: "og:site_name", content: "XOVA AI" },
      { property: "og:title", content: "XOVA AI | Your Intelligent AI Workspace" },
      {
        property: "og:description",
        content:
          "Chat, research, understand files and images, and create with AI in one intelligent workspace.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://xova-ai-your-intelligent-workspace.pages.dev/" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "XOVA AI | Your Intelligent AI Workspace" },
      {
        name: "twitter:description",
        content: "Your intelligent AI workspace for chat, research, and creation.",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon-16.png?v=6", sizes: "16x16", type: "image/png" },
      { rel: "icon", href: "/favicon-32.png?v=6", sizes: "32x32", type: "image/png" },
      { rel: "icon", href: "/favicon.svg?v=6", sizes: "any", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=6", sizes: "180x180" },
      { rel: "canonical", href: "https://xova-ai-your-intelligent-workspace.pages.dev/" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AppearanceProvider>
        <AuthProvider>
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <Outlet />
          <Toaster />
        </AuthProvider>
      </AppearanceProvider>
    </QueryClientProvider>
  );
}
