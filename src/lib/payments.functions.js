import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
const PaySchema = z.object({
    order_id: z.string().uuid(),
    /**
     * Until a real gateway (Razorpay/Stripe) is wired up, the checkout UI tells us
     * how the simulated payment resolved. With a live gateway this is replaced by a
     * server-side verification of the provider signature.
     */
    outcome: z.enum(["success", "failure"]).default("success"),
    reference: z.string().trim().max(120).optional(),
    reason: z.string().trim().max(200).optional(),
});
export const payOrder = createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((raw) => PaySchema.parse(raw))
    .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: order, error } = await supabase.rpc("settle_order_payment", {
        _order_id: data.order_id,
        _success: data.outcome === "success",
        _reference: data.reference ?? `sim_${Date.now()}`,
        _error: data.outcome === "failure" ? (data.reason ?? "Payment declined by bank") : undefined,
    });
    if (error)
        throw new Error(error.message);
    const row = Array.isArray(order) ? order[0] : order;
    if (!row)
        throw new Error("Payment could not be processed.");
    return {
        order_id: row.id,
        payment_status: row.payment_status,
        payment_error: row.payment_error,
        payment_attempts: row.payment_attempts,
        status: row.status,
    };
});
const CancelSchema = z.object({
    order_id: z.string().uuid(),
    reason: z.string().trim().max(200).optional(),
});
export const cancelOrder = createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((raw) => CancelSchema.parse(raw))
    .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: order, error } = await supabase.rpc("cancel_order", {
        _order_id: data.order_id,
        _reason: data.reason ?? "Cancelled by customer",
    });
    if (error)
        throw new Error(error.message);
    const row = Array.isArray(order) ? order[0] : order;
    if (!row)
        throw new Error("Order could not be cancelled.");
    return { order_id: row.id, status: row.status, payment_status: row.payment_status };
});
