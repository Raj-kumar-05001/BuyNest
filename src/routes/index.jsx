import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { ProductCard } from "@/components/product-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { USD_TO_INR } from "@/lib/format";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
export const Route = createFileRoute("/")({
    head: () => ({
        meta: [
            { title: "BuyNest — Shop premium goods in ₹" },
            { name: "description", content: "Curated electronics, fashion, home, beauty, sports, and books. Fast checkout, live order tracking. Prices in ₹." },
            { property: "og:title", content: "BuyNest — Shop premium goods" },
            { property: "og:description", content: "Curated electronics, fashion, home, beauty, sports, and books." },
        ],
    }),
    component: Home,
});
function Home() {
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("all");
    // Max price in ₹. Products are stored in USD cents and converted at render time.
    const [maxPrice, setMaxPrice] = useState(125000);
    const [sort, setSort] = useState("featured");
    const cats = useQuery({
        queryKey: ["categories"],
        queryFn: async () => {
            const { data, error } = await supabase.from("categories").select("slug, name").order("name");
            if (error)
                throw error;
            return data ?? [];
        },
    });
    const products = useQuery({
        queryKey: ["products", "all"],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("products")
                .select("id, name, price_cents, compare_price_cents, image_url, category, rating, review_count")
                .eq("is_active", true)
                .order("created_at", { ascending: false });
            if (error)
                throw error;
            return data ?? [];
        },
    });
    const filtered = useMemo(() => {
        let items = products.data ?? [];
        if (category !== "all")
            items = items.filter((p) => p.category === category);
        if (query.trim()) {
            const q = query.trim().toLowerCase();
            items = items.filter((p) => p.name.toLowerCase().includes(q));
        }
        items = items.filter((p) => (p.price_cents * USD_TO_INR) / 100 <= maxPrice);
        switch (sort) {
            case "price_asc":
                items = [...items].sort((a, b) => a.price_cents - b.price_cents);
                break;
            case "price_desc":
                items = [...items].sort((a, b) => b.price_cents - a.price_cents);
                break;
            case "rating":
                items = [...items].sort((a, b) => b.rating - a.rating);
                break;
        }
        return items;
    }, [products.data, category, query, maxPrice, sort]);
    return (<div className="min-h-screen">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="hero-glow pointer-events-none absolute inset-0" aria-hidden/>
        <div className="container-page relative grid gap-10 py-16 md:grid-cols-[1.1fr_1fr] md:py-24">
          <div className="fade-up flex flex-col justify-center">
            <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs uppercase tracking-widest text-muted-foreground backdrop-blur">
              <Sparkles className="size-3 text-accent"/>
              New season · Free shipping over ₹6,000
            </span>
            <h1 className="text-5xl leading-[1.05] md:text-7xl">
              Considered goods,<br />
              <span className="italic bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                everyday marketplace.
              </span>
            </h1>
            <p className="mt-5 max-w-md text-muted-foreground">
              A quiet, opinionated storefront for premium finds — electronics, fashion, home. Curated by
              independent sellers, delivered fast. Priced in ₹.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild className="shadow-sm">
                <a href="#shop">Shop the collection <ArrowRight className="ml-1 size-4"/></a>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/auth">Sell on BuyNest</Link>
              </Button>
            </div>
          </div>
          <div className="fade-up relative hidden md:block" style={{ animationDelay: "120ms" }}>
            <div className="grid grid-cols-2 gap-4">
              <img src="https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=700&q=80" alt="" className="col-span-1 aspect-[3/4] w-full rounded-xl object-cover shadow-[var(--shadow-lift)]"/>
              <img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&q=80" alt="" className="col-span-1 aspect-square w-full translate-y-8 rounded-xl object-cover shadow-[var(--shadow-lift)]"/>
              <img src="https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=700&q=80" alt="" className="col-span-1 aspect-square w-full -translate-y-4 rounded-xl object-cover shadow-[var(--shadow-lift)]"/>
              <img src="https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=700&q=80" alt="" className="col-span-1 aspect-[3/4] w-full rounded-xl object-cover shadow-[var(--shadow-lift)]"/>
            </div>
          </div>
        </div>
      </section>


      {/* Category chips */}
      <section className="border-b border-border/60">
        <div className="container-page flex flex-wrap items-center gap-2 py-6">
          <button onClick={() => setCategory("all")} className={"rounded-full border px-4 py-1.5 text-sm transition-all " +
            (category === "all"
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-card text-foreground hover:border-foreground/50")}>
            All
          </button>
          {cats.data?.map((c) => (<button key={c.slug} onClick={() => setCategory(c.slug)} className={"rounded-full border px-4 py-1.5 text-sm transition-all " +
                (category === c.slug
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-foreground hover:border-foreground/50")}>
              {c.name}
            </button>))}
        </div>
      </section>

      {/* Filters + Grid */}
      <section id="shop" className="container-page py-10">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/>
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products…" className="pl-9"/>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <SlidersHorizontal className="size-4"/>
            <span className="whitespace-nowrap">Under ₹{maxPrice.toLocaleString("en-IN")}</span>
            <div className="w-40">
              <Slider min={2000} max={200000} step={2000} value={[maxPrice]} onValueChange={(v) => setMaxPrice(v[0])}/>
            </div>
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v)}>
            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="featured">Featured</SelectItem>
              <SelectItem value="price_asc">Price: low to high</SelectItem>
              <SelectItem value="price_desc">Price: high to low</SelectItem>
              <SelectItem value="rating">Top rated</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {products.isLoading ? (<div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (<div key={i} className="aspect-[4/5] animate-pulse rounded-lg bg-muted"/>))}
          </div>) : filtered.length === 0 ? (<div className="rounded-lg border border-dashed border-border py-16 text-center text-muted-foreground">
            No products match your filters.
          </div>) : (<div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {filtered.map((p, i) => <ProductCard key={p.id} p={p} index={i}/>)}
          </div>)}
      </section>

      <footer className="mt-16 border-t border-border/60">
        <div className="container-page flex flex-col items-center justify-between gap-4 py-8 text-sm text-muted-foreground md:flex-row">
          <span>© {new Date().getFullYear()} BuyNest</span>
          <span>Built for makers, buyers, and everyone in between.</span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span>
              Developed by{" "}
              <span className="font-medium text-foreground">Raj Kumar Shukla</span>
            </span>
            <a
              href="https://github.com/Raj-kumar-05001"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-foreground"
            >
              GitHub
            </a>
            <a
              href="mailto:rajkumarshukla050012@gmail.com"
              className="transition-colors hover:text-foreground"
            >
              Email
            </a>
          </div>
        </div>
      </footer>
    </div>);
}
