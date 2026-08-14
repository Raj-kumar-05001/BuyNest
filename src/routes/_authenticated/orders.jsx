import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { formatPrice, formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Package, ArrowRight } from "lucide-react";
import { PAYMENT_LABEL, PAYMENT_TONE } from "@/lib/payment-status";
export const Route = createFileRoute("/_authenticated/orders")({
    head: () => ({
        meta: [
            { title: "My Orders — BuyNest" },
            { name: "description", content: "See every order you have placed on BuyNest, with payment status and live delivery tracking from packing to doorstep." },
            { property: "og:title", content: "My Orders — BuyNest" },
            { property: "og:description", content: "Payment status and live delivery tracking for your BuyNest orders." },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary" },
        ],
    }),
    component: OrdersPage,
});
const STATUS_LABEL = {
    placed: "Placed",
    packed: "Packed",
    shipped: "Shipped",
    out_for_delivery: "Out for delivery",
    delivered: "Delivered",
    cancelled: "Cancelled",
};
function OrdersPage() {
    const { data, isLoading } = useQuery({
        queryKey: ["my-orders"],
        queryFn: async () => {
            const { data: user } = await supabase.auth.getUser();
            if (!user.user)
                return [];
            const { data, error } = await supabase
                .from("orders")
                .select("id, status, payment_status, payment_error, total_cents, created_at, order_items(product_name, product_image, quantity)")
                .eq("buyer_id", user.user.id)
                .order("created_at", { ascending: false });
            if (error)
                throw error;
            return data ?? [];
        },
    });
    return (<div className="min-h-screen">
      <SiteHeader />
      <div className="container-page py-10">
        <h1 className="mb-8 text-4xl md:text-5xl">Your orders</h1>

        {isLoading ? (<div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (<div key={i} className="h-24 animate-pulse rounded-lg bg-muted"/>))}
          </div>) : !data || data.length === 0 ? (<div className="rounded-lg border border-dashed border-border py-20 text-center">
            <Package className="mx-auto mb-3 size-8 text-muted-foreground"/>
            <p className="text-muted-foreground">No orders yet.</p>
          </div>) : (<ul className="space-y-3">
            {data.map((o) => (<li key={o.id}>
                <Link to="/orders/$id" params={{ id: o.id }} className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 transition-all hover:border-foreground/40 hover:shadow-[var(--shadow-soft)]">
                  <div className="flex -space-x-2">
                    {o.order_items.slice(0, 3).map((it, i) => (<img key={i} src={it.product_image} alt="" className="size-12 rounded-full border-2 border-card object-cover"/>))}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm text-muted-foreground">Order #{o.id.slice(0, 8)}</div>
                    <div className="text-sm">
                      {o.order_items.length} item{o.order_items.length > 1 ? "s" : ""} · {formatDate(o.created_at)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">{formatPrice(o.total_cents)}</div>
                    <div className="mt-1 flex flex-wrap justify-end gap-1">
                      <Badge variant="secondary">{STATUS_LABEL[o.status]}</Badge>
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${PAYMENT_TONE[o.payment_status]}`}>
                        {PAYMENT_LABEL[o.payment_status]}
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="size-4 text-muted-foreground"/>
                </Link>
              </li>))}
          </ul>)}
      </div>
    </div>);
}
