import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { SiteHeader } from "@/components/site-header";
import { useCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { placeOrder } from "@/lib/orders.functions";
import { payOrder, cancelOrder } from "@/lib/payments.functions";
import { PaymentDialog } from "@/components/payment-dialog";
import { withRetry } from "@/lib/payment-status";
import { toast } from "sonner";
import { AlertTriangle, CreditCard, Lock, RotateCcw } from "lucide-react";
export const Route = createFileRoute("/_authenticated/checkout")({
    component: CheckoutPage,
    head: () => ({
        meta: [
            { title: "Checkout — BuyNest" },
            { name: "description", content: "Securely pay for your BuyNest order in ₹ and track it from placed to delivered." },
            { property: "og:title", content: "Checkout — BuyNest" },
            { property: "og:description", content: "Securely pay for your BuyNest order in ₹." },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary_large_image" },
        ],
    }),
});
function CheckoutPage() {
    const items = useCart((s) => s.items);
    const total = useCart((s) => s.total());
    const clear = useCart((s) => s.clear);
    const pendingOrderId = useCart((s) => s.pendingOrderId);
    const setPendingOrder = useCart((s) => s.setPendingOrder);
    const navigate = useNavigate();
    const place = useServerFn(placeOrder);
    const pay = useServerFn(payOrder);
    const cancel = useServerFn(cancelOrder);
    const [form, setForm] = useState({
        shipping_name: "",
        shipping_address: "",
        shipping_city: "",
        shipping_zip: "",
        shipping_phone: "",
    });
    const [submitting, setSubmitting] = useState(false);
    const [payOpen, setPayOpen] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [problem, setProblem] = useState(null);
    async function onSubmit(e) {
        e.preventDefault();
        if (items.length === 0)
            return toast.error("Your cart is empty");
        setProblem(null);
        // Resume an unpaid order instead of creating a duplicate one.
        if (pendingOrderId) {
            setPayOpen(true);
            return;
        }
        setSubmitting(true);
        try {
            const res = await withRetry(() => place({
                data: {
                    ...form,
                    items: items.map((i) => ({ product_id: i.id, quantity: i.quantity })),
                },
            }));
            setPendingOrder(res.order_id);
            setPayOpen(true);
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : "Failed to create your order";
            setProblem(msg);
            toast.error(msg);
        }
        finally {
            setSubmitting(false);
        }
    }
    async function onPaymentResult(outcome) {
        const orderId = pendingOrderId;
        if (!orderId)
            return setPayOpen(false);
        if (outcome === "cancelled") {
            setPayOpen(false);
            setProblem("Payment cancelled. Your order is saved as unpaid and your cart is untouched — retry whenever you're ready.");
            toast.message("Payment cancelled", { description: "Nothing was charged. Your cart is safe." });
            return;
        }
        setProcessing(true);
        try {
            const res = await withRetry(() => pay({ data: { order_id: orderId, outcome } }));
            if (res.payment_status === "paid") {
                clear(); // clears items + pendingOrderId, only after money is confirmed
                setPayOpen(false);
                toast.success("Payment successful — order confirmed!");
                navigate({ to: "/orders/$id", params: { id: orderId } });
                return;
            }
            setPayOpen(false);
            setProblem(`${res.payment_error ?? "Payment failed"} (attempt ${res.payment_attempts}). Your cart and order are intact — you can retry or cancel the order.`);
            toast.error("Payment failed");
        }
        catch (err) {
            // Stock ran out mid-payment, or the gateway is unreachable after retries.
            setPayOpen(false);
            const msg = err instanceof Error ? err.message : "Payment could not be processed";
            setProblem(`${msg}. Nothing was charged and your cart is unchanged.`);
            toast.error(msg);
        }
        finally {
            setProcessing(false);
        }
    }
    async function onCancelPendingOrder() {
        if (!pendingOrderId)
            return;
        try {
            await cancel({ data: { order_id: pendingOrderId, reason: "Cancelled at checkout" } });
            setPendingOrder(null);
            setProblem(null);
            toast.success("Order cancelled. Your cart is still here.");
        }
        catch (err) {
            toast.error(err instanceof Error ? err.message : "Could not cancel the order");
        }
    }
    return (<div className="min-h-screen">
      <SiteHeader />
      <div className="container-page py-10">
        <h1 className="mb-8 text-4xl md:text-5xl">Checkout</h1>

        {items.length === 0 ? (<div className="rounded-lg border border-dashed border-border py-16 text-center">
            <p className="mb-4 text-muted-foreground">Your cart is empty.</p>
            <Button asChild><Link to="/">Continue shopping</Link></Button>
          </div>) : (<form onSubmit={onSubmit} className="grid gap-10 md:grid-cols-[1fr_400px]">
            <div className="space-y-8">
              {problem && (<div className="animate-fade-up rounded-lg border border-destructive/40 bg-destructive/10 p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive"/>
                    <div className="flex-1 space-y-3">
                      <p className="text-sm text-destructive">{problem}</p>
                      {pendingOrderId && (<div className="flex flex-wrap gap-2">
                          <Button type="button" size="sm" onClick={() => { setProblem(null); setPayOpen(true); }}>
                            <RotateCcw className="size-4"/> Retry payment
                          </Button>
                          <Button type="button" size="sm" variant="outline" onClick={onCancelPendingOrder}>
                            Cancel order
                          </Button>
                          <Button type="button" size="sm" variant="ghost" asChild>
                            <Link to="/orders/$id" params={{ id: pendingOrderId }}>View order</Link>
                          </Button>
                        </div>)}
                    </div>
                  </div>
                </div>)}

              <section className="rounded-lg border border-border bg-card p-6">
                <h2 className="mb-4 text-lg font-medium">Shipping details</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" v={form.shipping_name} onC={(v) => setForm({ ...form, shipping_name: v })} required/>
                  <Field label="Phone" v={form.shipping_phone} onC={(v) => setForm({ ...form, shipping_phone: v })} required/>
                  <div className="sm:col-span-2">
                    <Field label="Address" v={form.shipping_address} onC={(v) => setForm({ ...form, shipping_address: v })} required/>
                  </div>
                  <Field label="City" v={form.shipping_city} onC={(v) => setForm({ ...form, shipping_city: v })} required/>
                  <Field label="ZIP" v={form.shipping_zip} onC={(v) => setForm({ ...form, shipping_zip: v })} required/>
                </div>
              </section>

              <section className="rounded-lg border border-border bg-card p-6">
                <h2 className="mb-2 flex items-center gap-2 text-lg font-medium">
                  <CreditCard className="size-5"/> Payment
                </h2>
                <p className="text-sm text-muted-foreground">
                  <Lock className="mr-1 inline size-3"/>
                  A sandbox payment sheet opens after you place the order. Your cart is only
                  emptied once payment is confirmed — failed or cancelled payments keep both
                  your cart and the unpaid order so you can retry.
                </p>
              </section>
            </div>

            <aside className="h-fit rounded-lg border border-border bg-card p-6">
              <h2 className="mb-4 text-lg font-medium">Summary</h2>
              <ul className="space-y-3">
                {items.map((i) => (<li key={i.id} className="flex items-center gap-3 text-sm">
                    <img src={i.image_url} alt="" className="size-12 rounded object-cover"/>
                    <div className="flex-1 truncate">
                      <div className="truncate">{i.name}</div>
                      <div className="text-muted-foreground">× {i.quantity}</div>
                    </div>
                    <div>{formatPrice(i.price_cents * i.quantity)}</div>
                  </li>))}
              </ul>
              <div className="my-4 h-px bg-border"/>
              <div className="flex justify-between font-semibold">
                <span>Total</span><span>{formatPrice(total)}</span>
              </div>
              <Button type="submit" size="lg" className="mt-6 w-full" disabled={submitting || processing}>
                {submitting
                ? "Creating order…"
                : pendingOrderId
                    ? "Resume payment"
                    : `Pay ${formatPrice(total)}`}
              </Button>
              {pendingOrderId && !problem && (<p className="mt-2 text-center text-xs text-muted-foreground">
                  You have an unpaid order — we'll finish that one instead of creating a new one.
                </p>)}
            </aside>
          </form>)}
      </div>

      <PaymentDialog open={payOpen} onOpenChange={(v) => {
            if (!v && !processing)
                onPaymentResult("cancelled");
            else
                setPayOpen(v);
        }} totalCents={total} processing={processing} onResult={onPaymentResult}/>
    </div>);
}
function Field({ label, v, onC, required }) {
    return (<div>
      <Label className="mb-1.5 block text-xs">{label}</Label>
      <Input value={v} onChange={(e) => onC(e.target.value)} required={required}/>
    </div>);
}
