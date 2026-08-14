import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatPrice, rupeesToMinor } from "@/lib/format";
import { Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
export const Route = createFileRoute("/_authenticated/seller/products")({
    head: () => ({
        meta: [
            { title: "My Listings — BuyNest Seller" },
            { name: "description", content: "Add, edit and retire product listings for your BuyNest shop, with pricing in ₹ and live stock counts." },
            { property: "og:title", content: "My Listings — BuyNest Seller" },
            { property: "og:description", content: "Manage listings, pricing and stock for your BuyNest shop." },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary" },
        ],
    }),
    component: SellerProducts,
});
const CATEGORIES = ["electronics", "fashion", "home", "beauty", "sports", "books"];
function SellerProducts() {
    const qc = useQueryClient();
    const [open, setOpen] = useState(false);
    const { data: userId } = useQuery({
        queryKey: ["me"],
        queryFn: async () => (await supabase.auth.getUser()).data.user?.id ?? null,
    });
    const products = useQuery({
        queryKey: ["seller-products", userId],
        enabled: !!userId,
        queryFn: async () => {
            const { data, error } = await supabase
                .from("products")
                .select("*")
                .eq("seller_id", userId)
                .order("created_at", { ascending: false });
            if (error)
                throw error;
            return data ?? [];
        },
    });
    const del = useMutation({
        mutationFn: async (id) => {
            // Remove the product record first. Storage cleanup is best-effort so a
            // stale image never prevents a seller from deleting a product.
            const { error } = await supabase.from("products").delete().eq("id", id);
            if (error)
                throw error;

            const { data: files } = await supabase.storage
                .from("product-images")
                .list(`${userId}/${id}`);

            if (files?.length) {
                await supabase.storage
                    .from("product-images")
                    .remove(files.map((file) => `${userId}/${id}/${file.name}`));
            }
        },
        onSuccess: () => {
            toast.success("Product removed");
            qc.invalidateQueries({ queryKey: ["seller-products"] });
        },
    });
    return (<div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl md:text-4xl">Products</h1>
          <p className="text-muted-foreground">Everything you're selling on BuyNest.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-1 size-4"/> New product</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Add a product</DialogTitle></DialogHeader>
            <ProductForm userId={userId ?? null} onDone={() => {
            setOpen(false);
            qc.invalidateQueries({ queryKey: ["seller-products"] });
        }}/>
          </DialogContent>
        </Dialog>
      </header>

      {products.isLoading ? (<div className="h-40 animate-pulse rounded-lg bg-muted"/>) : !products.data?.length ? (<div className="rounded-lg border border-dashed border-border py-20 text-center text-muted-foreground">
          No products yet. Add your first one.
        </div>) : (<ul className="divide-y divide-border rounded-lg border border-border bg-card">
          {products.data.map((p) => (<li key={p.id} className="flex items-center gap-4 p-4">
              <img src={p.image_url} alt="" className="size-14 rounded object-cover"/>
              <div className="flex-1">
                <div className="font-medium">{p.name}</div>
                <div className="text-sm text-muted-foreground">
                  {p.category} · Stock: {p.stock}
                </div>
              </div>
              <div className="font-medium">{formatPrice(p.price_cents)}</div>
              <Button variant="ghost" size="icon" onClick={() => del.mutate(p.id)}>
                <Trash2 className="size-4"/>
              </Button>
            </li>))}
        </ul>)}
    </div>);
}
function ProductForm({ userId, onDone }) {
    const [f, setF] = useState({
        name: "",
        description: "",
        price: "",
        category: "electronics",
        image_url: "",
        image_file: null,
        stock: "100",
    });
    const [saving, setSaving] = useState(false);
    const [imagePreview, setImagePreview] = useState("");
    function chooseImage(e) {
        const file = e.target.files?.[0] ?? null;
        if (!file) {
            setF((prev) => ({ ...prev, image_file: null }));
            setImagePreview("");
            return;
        }
        const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
        if (!allowedTypes.includes(file.type)) {
            e.target.value = "";
            return toast.error("Please choose a JPG, PNG, WEBP or GIF image.");
        }
        if (file.size > 5 * 1024 * 1024) {
            e.target.value = "";
            return toast.error("Image must be 5 MB or smaller.");
        }
        setF((prev) => ({ ...prev, image_file: file }));
        setImagePreview(URL.createObjectURL(file));
    }
    async function submit(e) {
        e.preventDefault();
        if (!userId)
            return;

        const price = parseFloat(f.price);
        if (!f.name.trim() || (!f.image_file && !f.image_url.trim()) || isNaN(price) || price <= 0) {
            return toast.error("Add a product image or image URL and enter a valid price.");
        }

        setSaving(true);

        let imageUrl = f.image_url.trim();
        let uploadedPath = "";
        let productId = "";

        // The products table requires image_url to be NOT NULL. When the seller
        // chooses a local file, create the product id first, upload the image
        // using that id, and only then insert the product with the final URL.
        if (f.image_file) {
            productId = crypto.randomUUID();

            const extension = f.image_file.name.split(".").pop()?.toLowerCase() || "jpg";
            uploadedPath = `${userId}/${productId}/image-${crypto.randomUUID()}.${extension}`;

            const { error: uploadError } = await supabase.storage
                .from("product-images")
                .upload(uploadedPath, f.image_file, {
                    cacheControl: "31536000",
                    contentType: f.image_file.type,
                    upsert: false,
                });

            if (uploadError) {
                setSaving(false);

                const message = String(uploadError.message || "").toLowerCase();
                const status = String(uploadError.statusCode || uploadError.status || "");

                if (message.includes("bucket not found") || message.includes("nosuchbucket")) {
                    return toast.error(
                        'Supabase cannot find the "product-images" bucket. Verify that BuyNest is using the same Supabase project where you created that bucket.'
                    );
                }

                if (message.includes("row-level security") || message.includes("not authorized") || message.includes("permission") || message.includes("unauthorized") || status === "401" || status === "403") {
                    return toast.error(
                        "Supabase blocked the image upload. Make sure you are signed in as a seller and that the product-image Storage policies are applied to this Supabase project."
                    );
                }

                if (status === "400" && (message.includes("mime") || message.includes("content type") || message.includes("file size") || message.includes("payload"))) {
                    return toast.error("Supabase rejected the image. Use JPG, PNG, WEBP or GIF and keep it at 5 MB or smaller.");
                }

                if (!imageUrl) {
                    return toast.error("No image URL was generated. Please choose an image again or provide a valid image URL.");
                }

                return toast.error(`Image upload failed (${status || "Storage"}): ${uploadError.message || "Unknown Supabase Storage error"}`);
            }

            const { data: publicUrlData } = supabase.storage
                .from("product-images")
                .getPublicUrl(uploadedPath);

            imageUrl = publicUrlData.publicUrl;
        }

        // Insert only after imageUrl is available, because products.image_url
        // is NOT NULL in the database schema.
        const productPayload = {
            ...(productId ? { id: productId } : {}),
            seller_id: userId,
            name: f.name.trim(),
            description: f.description.trim(),
            price_cents: rupeesToMinor(price),
            category: f.category,
            image_url: imageUrl,
            stock: parseInt(f.stock) || 0,
        };

        const { error: productError } = await supabase
            .from("products")
            .insert(productPayload);

        if (productError) {
            // If the database insert fails after a successful storage upload,
            // remove the orphaned image so storage stays clean.
            if (uploadedPath) {
                await supabase.storage.from("product-images").remove([uploadedPath]);
            }

            setSaving(false);
            return toast.error(productError.message || "Unable to create the product.");
        }

        setSaving(false);
        toast.success(f.image_file ? "Product and image saved" : "Product added");
        onDone();
    }
    return (<form onSubmit={submit} className="space-y-3">
      <div><Label>Name</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required/></div>
      <div><Label>Description</Label><Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} rows={3}/></div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Price (₹)</Label><Input type="number" step="1" min="1" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} required/></div>
        <div><Label>Stock</Label><Input type="number" value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })}/></div>
      </div>
      <div>
        <Label>Category</Label>
        <Select value={f.category} onValueChange={(v) => setF({ ...f, category: v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Product image</Label>
        <div className="rounded-lg border border-dashed border-border p-3">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-border bg-muted/30 px-4 py-3 text-sm hover:bg-muted">
            <Upload className="size-4" />
            <span>{f.image_file ? f.image_file.name : "Choose image from your device"}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={chooseImage} />
          </label>
          <p className="mt-2 text-xs text-muted-foreground">PNG, JPG, WEBP or GIF · maximum 5 MB</p>
          {imagePreview ? <img src={imagePreview} alt="Selected product" className="mt-3 h-32 w-full rounded-md object-cover" /> : null}
        </div>
        <div className="text-center text-xs text-muted-foreground">or use an image URL</div>
        <Input type="url" value={f.image_url} onChange={(e) => setF({ ...f, image_url: e.target.value })} placeholder="https://…" />
      </div>
      <Button type="submit" className="w-full" disabled={saving}>{saving ? "Saving…" : "Add product"}</Button>
    </form>);
}
