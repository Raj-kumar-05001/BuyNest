import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import { formatPrice } from "@/lib/format";
export function ProductCard({ p, index = 0 }) {
    const discount = p.compare_price_cents && p.compare_price_cents > p.price_cents
        ? Math.round(((p.compare_price_cents - p.price_cents) / p.compare_price_cents) * 100)
        : 0;
    return (<Link to="/products/$id" params={{ id: p.id }} className="fade-up group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]" style={{ animationDelay: `${Math.min(index * 40, 400)}ms` }}>
      <div className="relative aspect-[4/5] overflow-hidden bg-muted">
        <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"/>
        {discount > 0 && (<span className="absolute left-3 top-3 rounded-sm bg-foreground px-2 py-0.5 text-[11px] font-medium tracking-wide text-background">
            −{discount}%
          </span>)}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <span className="text-[11px] uppercase tracking-widest text-muted-foreground">{p.category}</span>
        <h3 className="line-clamp-1 text-sm font-medium text-foreground">{p.name}</h3>
        <div className="mt-1 flex items-center gap-2 text-sm">
          <span className="font-semibold">{formatPrice(p.price_cents)}</span>
          {p.compare_price_cents && p.compare_price_cents > p.price_cents && (<span className="text-xs text-muted-foreground line-through">
              {formatPrice(p.compare_price_cents)}
            </span>)}
        </div>
        <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <Star className="size-3 fill-current text-accent"/>
          <span>{p.rating.toFixed(1)}</span>
          <span>· {p.review_count}</span>
        </div>
      </div>
    </Link>);
}
