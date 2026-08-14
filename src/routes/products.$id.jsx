import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { Star, ShoppingBag, ShieldCheck, Truck, RotateCcw, ArrowLeft } from "lucide-react";
import { useCart } from "@/lib/cart-store";
import { toast } from "sonner";
export const Route = createFileRoute("/products/$id")({
    head: () => ({
        meta: [
            { title: "Product details — BuyNest" },
            { name: "description", content: "Full specifications, ratings and side-by-side comparisons with similar items. Add to cart and track your order end to end." },
            { property: "og:title", content: "Product details — BuyNest" },
            { property: "og:description", content: "Specs, ratings and comparisons before you buy on BuyNest." },
            { property: "og:type", content: "product" },
            { name: "twitter:card", content: "summary_large_image" },
        ],
    }),
    component: ProductPage,
});
function ProductPage() {
    const { id } = Route.useParams();
    const navigate = useNavigate();
    const add = useCart((s) => s.add);
    const { data: product, isLoading } = useQuery({
        queryKey: ["product", id],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("products")
                .select("*")
                .eq("id", id)
                .maybeSingle();
            if (error)
                throw error;
            return data;
        },
    });
    const { data: similar } = useQuery({
        queryKey: ["similar", product?.category, id],
        enabled: !!product,
        queryFn: async () => {
            const { data } = await supabase
                .from("products")
                .select("id, name, price_cents, image_url, rating")
                .eq("category", product.category)
                .neq("id", id)
                .limit(4);
            return data ?? [];
        },
    });
    return (<div className="min-h-screen">
      <SiteHeader />
      <div className="container-page py-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4"/> Back to shop
        </Link>
      </div>
      {isLoading || !product ? (<div className="container-page grid gap-10 pb-16 md:grid-cols-2">
          <div className="aspect-square animate-pulse rounded-lg bg-muted"/>
          <div className="space-y-3">
            <div className="h-8 w-2/3 animate-pulse rounded bg-muted"/>
            <div className="h-4 w-1/3 animate-pulse rounded bg-muted"/>
          </div>
        </div>) : (<>
          <div className="container-page grid gap-10 pb-14 md:grid-cols-2">
            <div className="fade-up overflow-hidden rounded-lg bg-muted">
              <img src={product.image_url} alt={product.name} className="h-full w-full object-cover"/>
            </div>
            <div className="fade-up flex flex-col" style={{ animationDelay: "80ms" }}>
              <span className="text-xs uppercase tracking-widest text-muted-foreground">{product.category}</span>
              <h1 className="mt-2 text-4xl leading-tight md:text-5xl">{product.name}</h1>
              <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                <Star className="size-4 fill-current text-accent"/>
                <span className="text-foreground">{Number(product.rating).toFixed(1)}</span>
                <span>· {product.review_count} reviews</span>
              </div>

              <div className="mt-6 flex items-end gap-3">
                <span className="text-3xl font-semibold">{formatPrice(product.price_cents)}</span>
                {product.compare_price_cents && product.compare_price_cents > product.price_cents && (<span className="pb-1 text-sm text-muted-foreground line-through">
                    {formatPrice(product.compare_price_cents)}
                  </span>)}
              </div>

              <p className="mt-6 max-w-prose text-muted-foreground">{product.description}</p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Button size="lg" onClick={() => {
                add({
                    id: product.id,
                    name: product.name,
                    price_cents: product.price_cents,
                    image_url: product.image_url,
                    seller_id: product.seller_id,
                });
                toast.success("Added to cart");
            }}>
                  <ShoppingBag className="mr-2 size-4"/> Add to cart
                </Button>
                <Button size="lg" variant="outline" onClick={() => {
                add({
                    id: product.id,
                    name: product.name,
                    price_cents: product.price_cents,
                    image_url: product.image_url,
                    seller_id: product.seller_id,
                });
                navigate({ to: "/checkout" });
            }}>
                  Buy now
                </Button>
              </div>

              <ul className="mt-10 grid gap-3 border-t border-border pt-6 text-sm text-muted-foreground">
                <li className="flex items-center gap-2"><Truck className="size-4"/> Free shipping over ₹6,000</li>
                <li className="flex items-center gap-2"><RotateCcw className="size-4"/> 30-day returns</li>
                <li className="flex items-center gap-2"><ShieldCheck className="size-4"/> Secure checkout</li>
              </ul>
            </div>
          </div>

          {/* Compare / similar */}
          {similar && similar.length > 0 && (<section className="container-page pb-16">
              <div className="mb-4 flex items-end justify-between">
                <h2 className="text-2xl">Compare with similar</h2>
                <span className="text-sm text-muted-foreground">In {product.category}</span>
              </div>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full min-w-[600px] text-sm">
                  <thead className="bg-surface text-muted-foreground">
                    <tr>
                      <th className="p-3 text-left">Product</th>
                      <th className="p-3 text-left">Price</th>
                      <th className="p-3 text-left">Rating</th>
                      <th className="p-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-border bg-accent/5">
                      <td className="flex items-center gap-3 p-3">
                        <img src={product.image_url} alt="" className="size-12 rounded object-cover"/>
                        <span className="font-medium">{product.name} (this)</span>
                      </td>
                      <td className="p-3 font-medium">{formatPrice(product.price_cents)}</td>
                      <td className="p-3">{Number(product.rating).toFixed(1)}</td>
                      <td className="p-3"></td>
                    </tr>
                    {similar.map((s) => (<tr key={s.id} className="border-t border-border">
                        <td className="flex items-center gap-3 p-3">
                          <img src={s.image_url} alt="" className="size-12 rounded object-cover"/>
                          <span>{s.name}</span>
                        </td>
                        <td className="p-3">{formatPrice(s.price_cents)}</td>
                        <td className="p-3">{Number(s.rating).toFixed(1)}</td>
                        <td className="p-3 text-right">
                          <Button asChild variant="ghost" size="sm">
                            <Link to="/products/$id" params={{ id: s.id }}>View</Link>
                          </Button>
                        </td>
                      </tr>))}
                  </tbody>
                </table>
              </div>
            </section>)}
        </>)}
    </div>);
}
