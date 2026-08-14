import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { ProductCard } from "@/components/product-card";
import { ArrowLeft } from "lucide-react";
export const Route = createFileRoute("/category/$slug")({
    head: ({ params }) => {
        const label = params.slug.charAt(0).toUpperCase() + params.slug.slice(1);
        return {
            meta: [
                { title: `${label} — Shop ${label} on BuyNest` },
                { name: "description", content: `Browse the ${params.slug} collection on BuyNest: curated picks from independent sellers, priced in ₹ with fast delivery and live order tracking.` },
                { property: "og:title", content: `${label} on BuyNest` },
                { property: "og:description", content: `Curated ${params.slug} from independent sellers, delivered fast.` },
                { property: "og:type", content: "website" },
                { name: "twitter:card", content: "summary_large_image" },
            ],
        };
    },
    component: CategoryPage,
});
function CategoryPage() {
    const { slug } = Route.useParams();
    const cat = useQuery({
        queryKey: ["category", slug],
        queryFn: async () => {
            const { data } = await supabase.from("categories").select("name").eq("slug", slug).maybeSingle();
            return data;
        },
    });
    const products = useQuery({
        queryKey: ["products", "cat", slug],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("products")
                .select("id, name, price_cents, compare_price_cents, image_url, category, rating, review_count")
                .eq("is_active", true)
                .eq("category", slug);
            if (error)
                throw error;
            return data ?? [];
        },
    });
    return (<div className="min-h-screen">
      <SiteHeader />
      <div className="container-page py-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4"/> All categories
        </Link>
      </div>
      <div className="container-page pb-16">
        <h1 className="mb-2 text-4xl md:text-5xl">{cat.data?.name ?? "Category"}</h1>
        <p className="mb-8 text-muted-foreground">
          {products.data?.length ?? 0} products
        </p>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {products.data?.map((p, i) => <ProductCard key={p.id} p={p} index={i}/>)}
        </div>
      </div>
    </div>);
}
