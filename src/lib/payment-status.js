export const PAYMENT_LABEL = {
    pending: "Payment pending",
    processing: "Payment processing",
    paid: "Paid",
    failed: "Payment failed",
    cancelled: "Payment cancelled",
    refunded: "Refunded",
};
/** Tailwind classes for a payment badge, using semantic tokens only. */
export const PAYMENT_TONE = {
    pending: "border-accent/40 bg-accent/10 text-accent-foreground",
    processing: "border-accent/40 bg-accent/10 text-accent-foreground",
    paid: "border-primary/30 bg-primary/10 text-primary",
    failed: "border-destructive/40 bg-destructive/10 text-destructive",
    cancelled: "border-border bg-muted text-muted-foreground",
    refunded: "border-border bg-muted text-muted-foreground",
};
export function isUnpaid(status) {
    return status === "pending" || status === "failed" || status === "processing";
}
/**
 * Retries a promise-returning action for transient failures (network blips),
 * but never for business errors like "out of stock" or "declined".
 */
export async function withRetry(fn, { attempts = 3, baseDelayMs = 400 } = {}) {
    let lastError;
    for (let i = 0; i < attempts; i++) {
        try {
            return await fn();
        }
        catch (err) {
            lastError = err;
            if (!isTransient(err) || i === attempts - 1)
                throw err;
            await new Promise((r) => setTimeout(r, baseDelayMs * 2 ** i));
        }
    }
    throw lastError;
}
function isTransient(err) {
    const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
    return (msg.includes("failed to fetch") ||
        msg.includes("network") ||
        msg.includes("timeout") ||
        msg.includes("temporarily") ||
        msg.includes("503") ||
        msg.includes("502"));
}
