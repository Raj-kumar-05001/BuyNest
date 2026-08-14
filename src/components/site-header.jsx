import { Link, useNavigate } from "@tanstack/react-router";
import { ShoppingBag, LayoutDashboard, LogOut, User as UserIcon, Package, Sun, Moon, Menu, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, isSeller } from "@/hooks/use-auth";
import { useCart } from "@/lib/cart-store";
import { useTheme } from "@/hooks/use-theme";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, } from "@/components/ui/dropdown-menu";
import { useState } from "react";

export function SiteHeader() {
    const { user, roles } = useAuth();
    const navigate = useNavigate();
    const count = useCart((s) => s.count());
    const { theme, toggle, mounted } = useTheme();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    async function signOut() {
        await supabase.auth.signOut();
        setMobileMenuOpen(false);
        navigate({ to: "/" });
    }

    function closeMobileMenu() {
        setMobileMenuOpen(false);
    }

    return (<header className="sticky top-0 z-40 border-b border-border/70 bg-background/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2" onClick={closeMobileMenu}>
          <span className="inline-flex size-8 items-center justify-center rounded-md bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-sm" aria-hidden>
            <ShoppingBag className="size-4"/>
          </span>
          <span className="text-2xl leading-none tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
            Buy<span className="italic text-accent">Nest</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <Link to="/" className="transition-colors hover:text-foreground">Shop</Link>
          <Link to="/category/$slug" params={{ slug: "electronics" }} className="transition-colors hover:text-foreground">Electronics</Link>
          <Link to="/category/$slug" params={{ slug: "fashion" }} className="transition-colors hover:text-foreground">Fashion</Link>
          <Link to="/category/$slug" params={{ slug: "home" }} className="transition-colors hover:text-foreground">Home</Link>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <Button variant="ghost" size="icon" aria-label="Toggle theme" onClick={toggle} className="text-muted-foreground hover:text-foreground">
            {mounted && theme === "dark" ? <Sun className="size-5"/> : <Moon className="size-5"/>}
          </Button>
          <Button asChild variant="ghost" size="icon" aria-label="Cart" className="relative">
            <Link to="/cart">
              <ShoppingBag className="size-5"/>
              {count > 0 && (<span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-accent text-[10px] font-medium text-accent-foreground">
                  {count}
                </span>)}
            </Link>
          </Button>

          <div className="hidden md:block">
            {user ? (<DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Account">
                  <UserIcon className="size-5"/>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate({ to: "/orders" })}>
                  <Package className="mr-2 size-4"/> My orders
                </DropdownMenuItem>
                {isSeller(roles) && (<DropdownMenuItem onClick={() => navigate({ to: "/seller" })}>
                    <LayoutDashboard className="mr-2 size-4"/> Seller dashboard
                  </DropdownMenuItem>)}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut}>
                  <LogOut className="mr-2 size-4"/> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>) : (<Button asChild size="sm">
              <Link to="/auth">Sign in</Link>
            </Button>)}
          </div>

          <Button
            variant="ghost"
            size="icon"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            className="md:hidden"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div id="mobile-navigation" className="border-t border-border/70 bg-background md:hidden">
          <nav className="container-page flex flex-col py-2 text-sm">
            <Link to="/" onClick={closeMobileMenu} className="rounded-md px-3 py-3 font-medium hover:bg-accent hover:text-accent-foreground">
              Shop
            </Link>
            <Link to="/category/$slug" params={{ slug: "electronics" }} onClick={closeMobileMenu} className="rounded-md px-3 py-3 hover:bg-accent hover:text-accent-foreground">
              Electronics
            </Link>
            <Link to="/category/$slug" params={{ slug: "fashion" }} onClick={closeMobileMenu} className="rounded-md px-3 py-3 hover:bg-accent hover:text-accent-foreground">
              Fashion
            </Link>
            <Link to="/category/$slug" params={{ slug: "home" }} onClick={closeMobileMenu} className="rounded-md px-3 py-3 hover:bg-accent hover:text-accent-foreground">
              Home
            </Link>

            <div className="my-1 border-t border-border/70" />

            {user ? (<>
              <Link to="/orders" onClick={closeMobileMenu} className="flex items-center gap-2 rounded-md px-3 py-3 hover:bg-accent hover:text-accent-foreground">
                <Package className="size-4" /> My orders
              </Link>
              {isSeller(roles) && (
                <Link to="/seller" onClick={closeMobileMenu} className="flex items-center gap-2 rounded-md px-3 py-3 hover:bg-accent hover:text-accent-foreground">
                  <LayoutDashboard className="size-4" /> Seller dashboard
                </Link>
              )}
              <button type="button" onClick={signOut} className="flex w-full items-center gap-2 rounded-md px-3 py-3 text-left hover:bg-accent hover:text-accent-foreground">
                <LogOut className="size-4" /> Sign out
              </button>
            </>) : (
              <Link to="/auth" onClick={closeMobileMenu} className="rounded-md px-3 py-3 font-medium hover:bg-accent hover:text-accent-foreground">
                Sign in
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>);
}
