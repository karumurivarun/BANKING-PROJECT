import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { AdminPanel } from "@/components/admin-panel";
import { AuthScreens } from "@/components/auth-screens";
import { DashboardShell } from "@/components/dashboard-shell";
import { LandingPage } from "@/components/landing-page";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "V Banking Services | VegaPay" },
      { name: "description", content: "V Banking Services with a dual-ledger account and VegaPay note-based wallet." },
      { property: "og:title", content: "V Banking Services | VegaPay" },
      { property: "og:description", content: "Manage your bank balance and VegaPay wallet, note by note." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=IBM+Plex+Sans:wght@400;500;600&display=swap" },
    ],
  }),
  component: Index,
});

function Index() {
  useEffect(() => {
    let mounted = true;
    void import("@/lib/vega-pay-engine").then(({ initializeVegaPay }) => {
      if (mounted) initializeVegaPay();
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <>
      <LandingPage />
      <AuthScreens />
      <AdminPanel />
      <DashboardShell />
    </>
  );
}
