import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
const CheckoutSchema = z.object({
    items: z
        .array(z.object({
        product_id: z.string().uuid(),
        quantity: z.number().int().positive().max(50),
    }))
        .min(1),
    shipping_name: z.string().trim().min(1).max(100),
    shipping_address: z.string().trim().min(1).max(200),
    shipping_city: z.string().trim().min(1).max(80),
    shipping_zip: z.string().trim().min(1).max(20),
    shipping_phone: z.string().trim().min(4).max(30),
});
export const placeOrder = createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((raw) => CheckoutSchema.parse(raw))
    .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const ids = data.items.map((i) => i.product_id);
    const { data: products, error: perr } = await supabase
        .from("products")
        .select("id, name, price_cents, image_url, seller_id, stock, is_active")
        .in("id", ids);
    if (perr)
        throw new Error(perr.message);
    if (!products || products.length !== ids.length) {
        throw new Error("Some products are no longer available.");
    }
    let total = 0;
    const rows = data.items.map((i) => {
        const p = products.find((x) => x.id === i.product_id);
        if (!p.is_active)
            throw new Error(`${p.name} is unavailable.`);
        if (p.stock < i.quantity)
            throw new Error(`${p.name} is out of stock.`);
        total += p.price_cents * i.quantity;
        return {
            product_id: p.id,
            seller_id: p.seller_id,
            quantity: i.quantity,
            price_cents: p.price_cents,
            product_name: p.name,
            product_image: p.image_url,
        };
    });
    const { data: order, error: oerr } = await supabase
        .from("orders")
        .insert({
        buyer_id: userId,
        total_cents: total,
        shipping_name: data.shipping_name,
        shipping_address: data.shipping_address,
        shipping_city: data.shipping_city,
        shipping_zip: data.shipping_zip,
        shipping_phone: data.shipping_phone,
    })
        .select("id")
        .single();
    if (oerr || !order)
        throw new Error(oerr?.message ?? "Failed to create order");
    const { error: ierr } = await supabase
        .from("order_items")
        .insert(rows.map((r) => ({ ...r, order_id: order.id })));
    if (ierr)
        throw new Error(ierr.message);
    return { order_id: order.id };
});
const UpdateStatusSchema = z.object({
    order_id: z.string().uuid(),
    status: z.enum(["placed", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"]),
});
export const updateOrderStatus = createServerFn({ method: "POST" })
    .middleware([requireSupabaseAuth])
    .inputValidator((raw) => UpdateStatusSchema.parse(raw))
    .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { error } = await supabase
        .from("orders")
        .update({ status: data.status })
        .eq("id", data.order_id);
    if (error)
        throw new Error(error.message);
    return { ok: true };
});
