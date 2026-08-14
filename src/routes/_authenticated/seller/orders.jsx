import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { updateOrderStatus } from "@/lib/orders.functions";
import { formatPrice, formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { toast } from "sonner";
export const Route = createFileRoute("/_authenticated/seller/orders")({
    head: () => ({
        meta: [
            { title: "Fulfilment Queue — BuyNest Seller" },
            { name: "description", content: "Work through paid orders for your BuyNest shop: pack, ship and mark deliveries as they progress." },
            { property: "og:title", content: "Fulfilment Queue — BuyNest Seller" },
            { property: "og:description", content: "Pack, ship and update paid orders for your shop." },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary" },
        ],
    }),
    component: SellerOrders,
});
const STATUSES = ["placed", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"];
function SellerOrders() {
    const qc = useQueryClient();
    const update = useServerFn(updateOrderStatus);
    const { data: userId } = useQuery({
        queryKey: ["me"],
        queryFn: async () => (await supabase.auth.getUser()).data.user?.id ?? null,
    });
    const orders = useQuery({
        queryKey: ["seller-orders", userId],
        enabled: !!userId,
        queryFn: async () => {
            const { data: items } = await supabase
                .from("order_items")
                .select("order_id, quantity, price_cents, product_name")
                .eq("seller_id", userId);
            const orderIds = Array.from(new Set((items ?? []).map((i) => i.order_id)));
            if (orderIds.length === 0)
                return [];
            const { data: ords } = await supabase
                .from("orders")
                .select("id, status, total_cents, created_at, shipping_name, shipping_city")
                .in("id", orderIds)
                // Only paid orders are fulfillable; unpaid/failed ones stay out of the queue.
                .eq("payment_status", "paid")
                .order("created_at", { ascending: false });
            return (ords ?? []).map((o) => ({
                ...o,
                items: (items ?? []).filter((i) => i.order_id === o.id),
            }));
        },
    });
    const mut = useMutation({
        mutationFn: async ({ order_id, status }) => update({ data: { order_id, status } }),
        onSuccess: () => {
            toast.success("Status updated");
            qc.invalidateQueries({ queryKey: ["seller-orders"] });
        },
        onError: (e) => toast.error(e.message),
    });
    return (<div className="space-y-6">
      <header>
        <h1 className="text-3xl md:text-4xl">Orders</h1>
        <p className="text-muted-foreground">Fulfill and track orders for your products.</p>
      </header>

      {orders.isLoading ? (<div className="h-40 animate-pulse rounded-lg bg-muted"/>) : !orders.data?.length ? (<div className="rounded-lg border border-dashed border-border py-20 text-center text-muted-foreground">
          No orders yet.
        </div>) : (<ul className="space-y-3">
          {orders.data.map((o) => (<li key={o.id} className="rounded-lg border border-border bg-card p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex-1">
                  <div className="text-sm text-muted-foreground">#{o.id.slice(0, 8)} · {formatDate(o.created_at)}</div>
                  <div className="font-medium">{o.shipping_name} · {o.shipping_city}</div>
                  <div className="mt-1 text-sm text-muted-foreground">
                    {o.items.map((i) => `${i.quantity}× ${i.product_name}`).join(", ")}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-medium">
                    {formatPrice(o.items.reduce((s, i) => s + i.price_cents * i.quantity, 0))}
                  </div>
                  <Badge variant="secondary" className="mt-1">{o.status.replace(/_/g, " ")}</Badge>
                </div>
                <Select value={o.status} onValueChange={(v) => mut.mutate({ order_id: o.id, status: v })}>
                  <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (<SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </li>))}
        </ul>)}
    </div>);
}
