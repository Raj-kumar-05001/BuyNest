import { CreditCard, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
/**
 * Stand-in payment sheet. Swap the three buttons for the real gateway handler
 * (Razorpay checkout.js / Stripe) — the rest of the flow already handles
 * success, failure and cancellation identically.
 */
export function PaymentDialog({ open, onOpenChange, totalCents, processing, onResult, }) {
    return (<Dialog open={open} onOpenChange={(v) => (processing ? null : onOpenChange(v))}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="size-5"/> Pay {formatPrice(totalCents)}
          </DialogTitle>
          <DialogDescription>
            Sandbox payment sheet. Choose an outcome to test how BuyNest handles it — your
            cart and order stay consistent either way.
          </DialogDescription>
        </DialogHeader>

        {processing ? (<div className="flex items-center justify-center gap-3 py-10 text-sm text-muted-foreground">
            <Loader2 className="size-5 animate-spin"/> Contacting payment gateway…
          </div>) : (<div className="grid gap-2 py-2">
            <Button onClick={() => onResult("success")} size="lg" className="w-full">
              <ShieldCheck className="size-4"/> Pay now (success)
            </Button>
            <Button onClick={() => onResult("failure")} variant="outline" size="lg" className="w-full">
              <XCircle className="size-4"/> Simulate failed payment
            </Button>
          </div>)}

        <DialogFooter>
          <Button variant="ghost" disabled={processing} onClick={() => onResult("cancelled")} className="w-full sm:w-auto">
            Cancel payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>);
}
