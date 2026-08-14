import { Check, Package, Truck, MapPin, Home, XCircle } from "lucide-react";
const STAGES = [
    { key: "placed", label: "Placed", Icon: Check },
    { key: "packed", label: "Packed", Icon: Package },
    { key: "shipped", label: "Shipped", Icon: Truck },
    { key: "out_for_delivery", label: "Out for delivery", Icon: MapPin },
    { key: "delivered", label: "Delivered", Icon: Home },
];
export function OrderStatusTracker({ status }) {
    if (status === "cancelled") {
        return (<div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-destructive">
        <XCircle className="size-5"/>
        <span className="text-sm font-medium">Order cancelled</span>
      </div>);
    }
    const currentIndex = STAGES.findIndex((s) => s.key === status);
    return (<ol className="grid grid-cols-5 gap-2">
      {STAGES.map((s, i) => {
            const done = i <= currentIndex;
            const active = i === currentIndex;
            return (<li key={s.key} className="flex flex-col items-center gap-2 text-center">
            <div className={"flex size-10 items-center justify-center rounded-full border transition-all " +
                    (done
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border bg-card text-muted-foreground") +
                    (active ? " ring-4 ring-accent/20" : "")}>
              <s.Icon className="size-4"/>
            </div>
            <span className={"text-[11px] " + (done ? "text-foreground" : "text-muted-foreground")}>
              {s.label}
            </span>
          </li>);
        })}
    </ol>);
}
