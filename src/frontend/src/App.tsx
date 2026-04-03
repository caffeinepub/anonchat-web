import { Toaster } from "@/components/ui/sonner";
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router";
import { useEffect, useState } from "react";
import ChatPage from "./pages/ChatPage";
import HomePage from "./pages/HomePage";
import ProfileSetupPage from "./pages/ProfileSetupPage";

const rootRoute = createRootRoute({
  component: () => (
    <div className="min-h-screen anon-gradient-bg">
      <Outlet />
      <Toaster
        theme="dark"
        position="top-right"
        toastOptions={{
          style: {
            background: "oklch(0.268 0.024 264)",
            border: "1px solid oklch(0.324 0.027 261.6)",
            color: "oklch(0.945 0.01 261.8)",
          },
        }}
      />
    </div>
  ),
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    const userId = localStorage.getItem("anonchat_userId");
    if (!userId) {
      throw redirect({ to: "/setup" });
    }
  },
  component: HomePage,
});

const setupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/setup",
  component: ProfileSetupPage,
});

const chatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/chat/$sessionId",
  beforeLoad: () => {
    const userId = localStorage.getItem("anonchat_userId");
    if (!userId) {
      throw redirect({ to: "/setup" });
    }
  },
  component: ChatPage,
});

const routeTree = rootRoute.addChildren([indexRoute, setupRoute, chatRoute]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
