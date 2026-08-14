import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/format";
import { TrendingUp, ShoppingCart, Boxes, DollarSign } from "lucide-react";
export const Route = createFileRoute("/_authenticated/seller/")({
    head: () => ({
        meta: [
            { title: "Seller Dashboard — BuyNest" },
            { name: "description", content: "Track paid revenue, units sold, live inventory and open fulfilment work for your BuyNest shop in one place." },
            { property: "og:title", content: "Seller Dashboard — BuyNest" },
            { property: "og:description", content: "Revenue, inventory and fulfilment stats for your BuyNest shop." },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary" },
        ],
    }),
    component: SellerDashboard,
});
function SellerDashboard() {
    const stats = useQuery({
        queryKey: ["seller-stats"],
        queryFn: async () => {
            const { data: user } = await supabase.auth.getUser();
            if (!user.user)
                return null;
            const uid = user.user.id;
            const [products, items] = await Promise.all([
                supabase.from("products").select("id, stock", { count: "exact" }).eq("seller_id", uid),
                supabase.from("order_items").select("quantity, price_cents, orders!inner(payment_status)").eq("seller_id", uid).eq("orders.payment_status", "paid"),
            ]);
            const revenue = (items.data ?? []).reduce((s, r) => s + r.price_cents * r.quantity, 0);
            const units = (items.data ?? []).reduce((s, r) => s + r.quantity, 0);
            return {
                productCount: products.count ?? 0,
                orders: items.data?.length ?? 0,
                revenue,
                units,
            };
        },
    });
    const s = stats.data;
    const cards = [
        { label: "Revenue", value: s ? formatPrice(s.revenue) : "—", Icon: DollarSign },
        { label: "Units sold", value: s ? String(s.units) : "—", Icon: TrendingUp },
        { label: "Order lines", value: s ? String(s.orders) : "—", Icon: ShoppingCart },
        { label: "Products", value: s ? String(s.productCount) : "—", Icon: Boxes },
    ];
    return (<div className="space-y-6">
      <header>
        <h1 className="text-3xl md:text-4xl">Overview</h1>
        <p className="text-muted-foreground">Your storefront at a glance.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (<div key={c.label} className="rounded-lg border border-border bg-card p-5">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-sm">{c.label}</span>
              <c.Icon className="size-4"/>
            </div>
            <div className="mt-2 text-2xl font-semibold">{c.value}</div>
          </div>))}
      </div>
      <div className="rounded-lg border border-dashed border-border bg-surface p-8 text-sm text-muted-foreground">
        <p className="mb-2 font-medium text-foreground">Getting started</p>
        <ol className="list-inside list-decimal space-y-1">
          <li>Add your first product under <em>Products</em>.</li>
          <li>Track incoming orders and update their fulfillment status under <em>Orders</em>.</li>
          <li>Revenue counts only orders whose payment has settled.</li>
        </ol>
      </div>
    </div>);
}
