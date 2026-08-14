import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Store, ShoppingBag, ArrowLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";
export const Route = createFileRoute("/auth")({
    head: () => ({
        meta: [
            { title: "Sign in · BuyNest" },
            { name: "description", content: "Sign in or create an account as a buyer or seller." },
        ],
    }),
    component: AuthPage,
});
const signupSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6, "At least 6 characters"),
    full_name: z.string().trim().min(1).max(80),
});
function GoogleIcon({ className = "size-4" }) {
    return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M21.35 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.24a4.48 4.48 0 0 1-1.95 2.94v2.44h3.15c1.84-1.69 2.91-4.18 2.91-7.21Z"/>
          <path fill="#34A853" d="M12 21.6c2.63 0 4.84-.87 6.45-2.36l-3.15-2.44c-.87.58-1.98.93-3.3.93-2.54 0-4.69-1.72-5.46-4.03H3.29v2.52A9.75 9.75 0 0 0 12 21.6Z"/>
          <path fill="#FBBC05" d="M6.54 13.7A5.86 5.86 0 0 1 6.23 12c0-.59.11-1.17.31-1.7V7.78H3.29A9.75 9.75 0 0 0 2.25 12c0 1.57.38 3.05 1.04 4.22l3.25-2.52Z"/>
          <path fill="#EA4335" d="M12 6.27c1.43 0 2.72.49 3.73 1.46l2.8-2.8C16.84 3.35 14.63 2.4 12 2.4a9.75 9.75 0 0 0-8.71 5.38l3.25 2.52C7.31 7.99 9.46 6.27 12 6.27Z"/>
        </svg>
    );
}
function AuthPage() {
    const navigate = useNavigate();
    const [role, setRole] = useState("buyer");
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [fullName, setFullName] = useState("");
    async function handleSignIn(e) {
        e.preventDefault();
        setLoading(true);
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        setLoading(false);
        if (error)
            return toast.error(error.message);
        toast.success("Signed in");
        navigate({ to: "/" });
    }
    async function handleSignUp(e) {
        e.preventDefault();
        const parsed = signupSchema.safeParse({ email, password, full_name: fullName });
        if (!parsed.success)
            return toast.error(parsed.error.issues[0].message);
        setLoading(true);
        const { error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                emailRedirectTo: window.location.origin,
                data: { full_name: fullName, role },
            },
        });
        setLoading(false);
        if (error)
            return toast.error(error.message);
        toast.success("Account created — you're signed in");
        navigate({ to: role === "seller" ? "/seller" : "/" });
    }
    async function handleGoogleSignIn() {
        setLoading(true);
        try {
            const { error } = await supabase.auth.signInWithOAuth({
                provider: "google",
                options: {
                    redirectTo: window.location.origin,
                },
            });

            if (error) {
                const providerDisabled =
                    error.code === "validation_failed" ||
                    /unsupported provider|provider is not enabled/i.test(error.message ?? "");

                if (providerDisabled) {
                    toast.error("Google login is not enabled yet.", {
                        description: "Enable Google in Supabase → Authentication → Providers → Google, then try again.",
                        duration: 7000,
                    });
                } else if (/redirect|url/i.test(error.message ?? "")) {
                    toast.error("Google login redirect is not configured.", {
                        description: "Add this site's URL to the allowed Redirect URLs in Supabase Authentication settings.",
                        duration: 7000,
                    });
                } else {
                    toast.error("Unable to continue with Google.", {
                        description: error.message || "Please try again or use email and password.",
                        duration: 6000,
                    });
                }

                setLoading(false);
                return;
            }

            // OAuth redirects away from the page, so loading is intentionally
            // left enabled while the provider flow is in progress.
        } catch (error) {
            setLoading(false);
            toast.error("Unable to start Google login.", {
                description: error instanceof Error ? error.message : "Please try again later.",
                duration: 6000,
            });
        }
    }
    return (<div className="min-h-screen bg-surface">
      <div className="container-page py-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4"/> Back to shop
        </Link>
      </div>
      <div className="container-page grid gap-10 pb-16 md:grid-cols-2 md:pt-8">
        <div className="hidden flex-col justify-center md:flex">
          <h1 className="text-5xl leading-tight md:text-6xl">
            Welcome to <span className="italic text-accent">BuyNest</span>.
          </h1>
          <p className="mt-4 max-w-md text-muted-foreground">
            Shop curated pieces, or open a storefront in minutes. Choose <em>Buyer</em> to shop, or <em>Seller</em> to
            manage products, orders, and analytics.
          </p>
        </div>

        <div className="fade-up mx-auto w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
          <div className="mb-5 grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
            <button onClick={() => setRole("buyer")} className={"flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm transition-all " +
            (role === "buyer" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground")}>
              <ShoppingBag className="size-4"/> Buyer
            </button>
            <button onClick={() => setRole("seller")} className={"flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm transition-all " +
            (role === "seller" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground")}>
              <Store className="size-4"/> Seller
            </button>
          </div>

          <Tabs defaultValue="signin">
            <TabsList className="w-full">
              <TabsTrigger value="signin" className="flex-1">Sign in</TabsTrigger>
              <TabsTrigger value="signup" className="flex-1">Create account</TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="mt-4">
              <form onSubmit={handleSignIn} className="space-y-3">
                <div>
                  <Label htmlFor="si-email">Email</Label>
                  <Input id="si-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}/>
                </div>
                <div>
                  <Label htmlFor="si-pass">Password</Label>
                  <Input id="si-pass" type="password" required value={password} onChange={(e) => setPassword(e.target.value)}/>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Signing in…" : `Sign in as ${role}`}
                </Button>
                <div className="relative py-1">
                  <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border"/></div>
                  <div className="relative flex justify-center text-xs"><span className="bg-card px-2 text-muted-foreground">or</span></div>
                </div>
                <Button type="button" variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={loading}>
                  <GoogleIcon className="mr-2 size-4" /> Continue with Google
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup" className="mt-4">
              <form onSubmit={handleSignUp} className="space-y-3">
                <div>
                  <Label htmlFor="su-name">Full name</Label>
                  <Input id="su-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={80}/>
                </div>
                <div>
                  <Label htmlFor="su-email">Email</Label>
                  <Input id="su-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}/>
                </div>
                <div>
                  <Label htmlFor="su-pass">Password</Label>
                  <Input id="su-pass" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}/>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Creating…" : `Create ${role} account`}
                </Button>
                <div className="relative py-1">
                  <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border"/></div>
                  <div className="relative flex justify-center text-xs"><span className="bg-card px-2 text-muted-foreground">or</span></div>
                </div>
                <Button type="button" variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={loading}>
                  <GoogleIcon className="mr-2 size-4" /> Continue with Google
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  {role === "seller"
            ? "You'll land on the seller dashboard where you can list products."
            : "Start shopping right away."}
                </p>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>);
}
