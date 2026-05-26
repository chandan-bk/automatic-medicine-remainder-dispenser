import { Outlet, Link, createRootRoute, HeadContent, Scripts, useLocation, Navigate } from "@tanstack/react-router";
import { BottomNav } from "@/components/BottomNav";
import { useAuth } from "@/hooks/use-auth";
import { ResponsivePhoneFrame } from "@/components/PhoneFrame";

import appCss from "../styles.css?url";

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

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "MedMinder — Smart Medicine Reminder" },
      { name: "description", content: "Your smart companion for medication reminders and adherence tracking" },
      { name: "author", content: "Spark Engine" },
      { property: "og:title", content: "MedMinder — Smart Medicine Reminder" },
      { property: "og:description", content: "Your smart companion for medication reminders and adherence tracking" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@SparkEngine" },
      { name: "twitter:title", content: "MedMinder — Smart Medicine Reminder" },
      { name: "twitter:description", content: "Your smart companion for medication reminders and adherence tracking" },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/7850f0e3-f5ab-4529-925f-499e8f864053/id-preview-ed440efa--600251ec-5c93-4059-b61d-f12620a2d1c0.lovable.app-1779698267925.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/7850f0e3-f5ab-4529-925f-499e8f864053/id-preview-ed440efa--600251ec-5c93-4059-b61d-f12620a2d1c0.lovable.app-1779698267925.png" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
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
  const { user, loading } = useAuth();
  const location = useLocation();
  const isLoginPage = location.pathname === "/login";
  const isSimulatorPage = location.pathname === "/simulator";

  if (loading) {
    return (
      <ResponsivePhoneFrame>
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      </ResponsivePhoneFrame>
    );
  }

  // Show login page without bottom nav
  if (isLoginPage) {
    return (
      <ResponsivePhoneFrame>
        <Outlet />
      </ResponsivePhoneFrame>
    );
  }

  // Simulator gets full-width layout (no phone frame)
  if (isSimulatorPage) {
    return <Outlet />;
  }

  // Redirect to login if not authenticated
  if (!user) {
    return (
      <ResponsivePhoneFrame>
        <LoginRedirect />
      </ResponsivePhoneFrame>
    );
  }

  return (
    <ResponsivePhoneFrame>
      <div className="flex min-h-full flex-1 flex-col">
        <div className="flex-1">
          <Outlet />
        </div>
        <BottomNav />
      </div>
    </ResponsivePhoneFrame>
  );
}

function LoginRedirect() {
  return <Navigate to="/login" />;
}
