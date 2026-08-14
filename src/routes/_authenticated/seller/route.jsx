import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { useAuth, isSeller } from "@/hooks/use-auth";
import { SiteHeader } from "@/components/site-header";
import { LayoutDashboard, Boxes, Receipt } from "lucide-react";
export const Route = createFileRoute("/_authenticated/seller")({
    component: SellerLayout,
});
function SellerLayout() {
    const { roles, loading } = useAuth();
    const { pathname } = useLocation();
    if (loading)
        return <div className="min-h-screen"/>;
    if (!isSeller(roles)) {
        return (<div className="min-h-screen">
        <SiteHeader />
        <div className="container-page py-20 text-center">
          <h1 className="text-3xl">Seller access only</h1>
          <p className="mt-2 text-muted-foreground">
            Your account is a buyer account. Create a seller account from{" "}
            <Link to="/auth" className="underline">the sign-in page</Link> to access the dashboard.
          </p>
        </div>
      </div>);
    }
    const nav = [
        { to: "/seller", label: "Overview", Icon: LayoutDashboard, exact: true },
        { to: "/seller/products", label: "Products", Icon: Boxes },
        { to: "/seller/orders", label: "Orders", Icon: Receipt },
    ];
    return (<div className="min-h-screen">
      <SiteHeader />
      <div className="container-page grid gap-8 py-8 md:grid-cols-[220px_1fr]">
        <aside className="h-fit rounded-lg border border-border bg-card p-2">
          <nav className="flex flex-col">
            {nav.map((n) => {
            const active = n.exact ? pathname === n.to : pathname.startsWith(n.to);
            return (<Link key={n.to} to={n.to} className={"flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors " +
                    (active ? "bg-foreground text-background" : "text-foreground hover:bg-muted")}>
                  <n.Icon className="size-4"/> {n.label}
                </Link>);
        })}
          </nav>
        </aside>
        <main>
          <Outlet />
        </main>
      </div>
    </div>);
}
