import { create } from "zustand";
import { persist } from "zustand/middleware";
export const useCart = create()(persist((set, get) => ({
    items: [],
    pendingOrderId: null,
    setPendingOrder: (id) => set({ pendingOrderId: id }),
    add: (item, qty = 1) => set((s) => {
        const existing = s.items.find((i) => i.id === item.id);
        if (existing) {
            return {
                items: s.items.map((i) => i.id === item.id ? { ...i, quantity: i.quantity + qty } : i),
            };
        }
        return { items: [...s.items, { ...item, quantity: qty }] };
    }),
    remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
    setQty: (id, qty) => set((s) => ({
        items: qty <= 0
            ? s.items.filter((i) => i.id !== id)
            : s.items.map((i) => (i.id === id ? { ...i, quantity: qty } : i)),
    })),
    clear: () => set({ items: [], pendingOrderId: null }),
    total: () => get().items.reduce((s, i) => s + i.price_cents * i.quantity, 0),
    count: () => get().items.reduce((s, i) => s + i.quantity, 0),
}), { name: "cart-v1" }));
