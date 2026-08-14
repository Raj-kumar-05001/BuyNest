import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { OrderStatusTracker } from "@/components/order-status-tracker";
import { PaymentDialog } from "@/components/payment-dialog";
import { payOrder, cancelOrder } from "@/lib/payments.functions";
import { PAYMENT_LABEL, PAYMENT_TONE, isUnpaid, withRetry } from "@/lib/payment-status";
import { useCart } from "@/lib/cart-store";
import { formatPrice, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";
export const Route = createFileRoute("/_authenticated/orders/$id")({
    component: OrderDetailPage,
    head: () => ({
        meta: [
            { title: "Order details — BuyNest" },
            { name: "description", content: "Track your BuyNest order, review payment status, retry a failed payment or cancel." },
            { property: "og:title", content: "Order details — BuyNest" },
            { property: "og:description", content: "Track your BuyNest order and manage its payment." },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary_large_image" },
        ],
    }),
});
function OrderDetailPage() {
    const { id } = Route.useParams();
    const qc = useQueryClient();
    const pay = useServerFn(payOrder);
    const cancel = useServerFn(cancelOrder);
    const pendingOrderId = useCart((s) => s.pendingOrderId);
    const setPendingOrder = useCart((s) => s.setPendingOrder);
    const [payOpen, setPayOpen] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const { data, isLoading } = useQuery({
        queryKey: ["order", id],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("orders")
                .select("*, order_items(*), order_status_history(status, created_at)")
                .eq("id", id)
                .maybeSingle();
            if (error)
                throw error;
            return data;
        },
    });
    async function refresh() {
        await qc.invalidateQueries({ queryKey: ["order", id] });
        await qc.invalidateQueries({ queryKey: ["my-orders"] });
    }
    async function onPaymentResult(outcome) {
        if (outcome === "cancelled") {
            setPayOpen(false);
            toast.message("Payment cancelled", { description: "Nothing was charged." });
            return;
        }
        setProcessing(true);
        try {
            const res = await withRetry(() => pay({ data: { order_id: id, outcome } }));
            setPayOpen(false);
            if (res.payment_status === "paid") {
                if (pendingOrderId === id)
                    setPendingOrder(null);
                toast.success("Payment successful — order confirmed!");
            }
            else {
                toast.error(res.payment_error ?? "Payment failed");
            }
            await refresh();
        }
        catch (err) {
            setPayOpen(false);
            toast.error(err instanceof Error ? err.message : "Payment could not be processed");
            await refresh();
        }
        finally {
            setProcessing(false);
        }
    }
    async function onCancelOrder() {
        setCancelling(true);
        try {
            await cancel({ data: { order_id: id, reason: "Cancelled by customer" } });
            if (pendingOrderId === id)
                setPendingOrder(null);
            toast.success("Order cancelled");
            await refresh();
        }
        catch (err) {
            toast.error(err instanceof Error ? err.message : "Could not cancel this order");
        }
        finally {
            setCancelling(false);
        }
    }
    const paymentStatus = (data?.payment_status ?? "pending");
    const orderStatus = (data?.status ?? "placed");
    const canCancel = !["shipped", "out_for_delivery", "delivered", "cancelled"].includes(orderStatus);
    return (<div className="min-h-screen">
      <SiteHeader />
      <div className="container-page py-6">
        <Link to="/orders" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4"/> All orders
        </Link>
      </div>
      <div className="container-page pb-16">
        {isLoading || !data ? (<div className="h-40 animate-pulse rounded-lg bg-muted"/>) : (<div className="space-y-8">
            <header className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl">Order #{data.id.slice(0, 8)}</h1>
                <p className="text-muted-foreground">Placed {formatDate(data.created_at)}</p>
              </div>
              <span className={`rounded-full border px-3 py-1 text-xs font-medium ${PAYMENT_TONE[paymentStatus]}`}>
                {PAYMENT_LABEL[paymentStatus]}
              </span>
            </header>

            {isUnpaid(paymentStatus) && orderStatus !== "cancelled" && (<section className="animate-fade-up rounded-lg border border-destructive/40 bg-destructive/10 p-5">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive"/>
                  <div className="flex-1 space-y-3">
                    <div>
                      <p className="font-medium text-destructive">
                        {paymentStatus === "failed" ? "Payment failed" : "Payment not completed"}
                      </p>
                      <p className="text-sm text-destructive/90">
                        {data.payment_error ?? "This order is reserved but unpaid."}{" "}
                        {data.payment_attempts > 0 && `${data.payment_attempts} attempt${data.payment_attempts > 1 ? "s" : ""} so far. `}
                        Nothing has been charged and stock is only deducted once payment succeeds.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => setPayOpen(true)} disabled={processing}>
                        <RotateCcw className="size-4"/> Retry payment
                      </Button>
                      <Button size="sm" variant="outline" onClick={onCancelOrder} disabled={cancelling}>
                        {cancelling ? "Cancelling…" : "Cancel order"}
                      </Button>
                    </div>
                  </div>
                </div>
              </section>)}

            <section className="rounded-lg border border-border bg-card p-6">
              <OrderStatusTracker status={orderStatus}/>
              {data.order_status_history && data.order_status_history.length > 0 && (<ul className="mt-6 space-y-1 text-sm text-muted-foreground">
                  {[...data.order_status_history]
                    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                    .map((h, i) => (<li key={i}>
                        <span className="text-foreground">{h.status.replace(/_/g, " ")}</span> ·{" "}
                        {new Date(h.created_at).toLocaleString()}
                      </li>))}
                </ul>)}
              {paymentStatus === "paid" && canCancel && (<div className="mt-6 border-t border-border pt-4">
                  <Button size="sm" variant="outline" onClick={onCancelOrder} disabled={cancelling}>
                    {cancelling ? "Cancelling…" : "Cancel order & refund"}
                  </Button>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Cancelling returns the items to stock and marks the payment refunded.
                  </p>
                </div>)}
            </section>

            <div className="grid gap-6 md:grid-cols-[1fr_320px]">
              <section className="rounded-lg border border-border bg-card p-6">
                <h2 className="mb-4 text-lg font-medium">Items</h2>
                <ul className="divide-y divide-border">
                  {data.order_items.map((it) => (<li key={it.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                      <img src={it.product_image} alt="" className="size-16 rounded object-cover"/>
                      <div className="flex-1">
                        <div className="font-medium">{it.product_name}</div>
                        <div className="text-sm text-muted-foreground">× {it.quantity}</div>
                      </div>
                      <div className="text-right font-medium">{formatPrice(it.price_cents * it.quantity)}</div>
                    </li>))}
                </ul>
                <div className="mt-4 flex justify-between border-t border-border pt-4 font-semibold">
                  <span>Total</span><span>{formatPrice(data.total_cents)}</span>
                </div>
              </section>

              <aside className="h-fit rounded-lg border border-border bg-card p-6 text-sm">
                <h2 className="mb-3 text-lg font-medium">Shipping</h2>
                <div className="space-y-1 text-muted-foreground">
                  <div className="text-foreground">{data.shipping_name}</div>
                  <div>{data.shipping_address}</div>
                  <div>{data.shipping_city}, {data.shipping_zip}</div>
                  <div>{data.shipping_phone}</div>
                </div>
              </aside>
            </div>
          </div>)}
      </div>

      <PaymentDialog open={payOpen} onOpenChange={(v) => {
            if (!v && !processing)
                onPaymentResult("cancelled");
            else
                setPayOpen(v);
        }} totalCents={data?.total_cents ?? 0} processing={processing} onResult={onPaymentResult}/>
    </div>);
}
