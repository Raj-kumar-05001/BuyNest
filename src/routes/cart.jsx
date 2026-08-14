import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { useCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, ShoppingBag } from "lucide-react";
export const Route = createFileRoute("/cart")({
    head: () => ({
        meta: [
            { title: "Your Cart — BuyNest" },
            { name: "description", content: "Review the items in your BuyNest cart, adjust quantities and head to a fast, secure checkout. All prices in ₹." },
            { property: "og:title", content: "Your Cart — BuyNest" },
            { property: "og:description", content: "Review your items and check out securely on BuyNest." },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary_large_image" },
        ],
    }),
    component: CartPage,
});
function CartPage() {
    const items = useCart((s) => s.items);
    const setQty = useCart((s) => s.setQty);
    const remove = useCart((s) => s.remove);
    const total = useCart((s) => s.total());
    const navigate = useNavigate();
    return (<div className="min-h-screen">
      <SiteHeader />
      <div className="container-page py-10">
        <h1 className="mb-8 text-4xl md:text-5xl">Your cart</h1>

        {items.length === 0 ? (<div className="rounded-lg border border-dashed border-border py-20 text-center">
            <ShoppingBag className="mx-auto mb-3 size-8 text-muted-foreground"/>
            <p className="mb-6 text-muted-foreground">Your cart is empty.</p>
            <Button asChild><Link to="/">Continue shopping</Link></Button>
          </div>) : (<div className="grid gap-10 md:grid-cols-[1fr_360px]">
            <ul className="divide-y divide-border rounded-lg border border-border bg-card">
              {items.map((i) => (<li key={i.id} className="flex gap-4 p-4">
                  <img src={i.image_url} alt="" className="size-24 rounded object-cover"/>
                  <div className="flex flex-1 flex-col">
                    <Link to="/products/$id" params={{ id: i.id }} className="font-medium hover:underline">
                      {i.name}
                    </Link>
                    <span className="text-sm text-muted-foreground">{formatPrice(i.price_cents)}</span>
                    <div className="mt-auto flex items-center gap-3">
                      <Input type="number" min={1} value={i.quantity} onChange={(e) => setQty(i.id, parseInt(e.target.value) || 1)} className="w-20"/>
                      <button onClick={() => remove(i.id)} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-destructive">
                        <Trash2 className="size-4"/> Remove
                      </button>
                    </div>
                  </div>
                  <div className="text-right font-medium">
                    {formatPrice(i.price_cents * i.quantity)}
                  </div>
                </li>))}
            </ul>

            <aside className="h-fit rounded-lg border border-border bg-card p-6">
              <h2 className="mb-4 text-lg font-medium">Order summary</h2>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(total)}</dd></div>
                <div className="flex justify-between text-muted-foreground"><dt>Shipping</dt><dd>Calculated at checkout</dd></div>
              </dl>
              <div className="my-4 h-px bg-border"/>
              <div className="flex justify-between text-base font-semibold">
                <span>Total</span><span>{formatPrice(total)}</span>
              </div>
              <Button size="lg" className="mt-6 w-full" onClick={() => navigate({ to: "/checkout" })}>
                Checkout
              </Button>
            </aside>
          </div>)}
      </div>
    </div>);
}
