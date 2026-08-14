import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
export function useAuth() {
    const [session, setSession] = useState(null);
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        let mounted = true;
        const loadRoles = async (userId) => {
            if (!userId) {
                setRoles([]);
                return;
            }
            const { data } = await supabase
                .from("user_roles")
                .select("role")
                .eq("user_id", userId);
            if (mounted)
                setRoles((data ?? []).map((r) => r.role));
        };
        supabase.auth.getSession().then(({ data }) => {
            if (!mounted)
                return;
            setSession(data.session);
            loadRoles(data.session?.user.id).finally(() => mounted && setLoading(false));
        });
        const { data: sub } = supabase.auth.onAuthStateChange((_evt, s) => {
            setSession(s);
            loadRoles(s?.user.id);
        });
        return () => {
            mounted = false;
            sub.subscription.unsubscribe();
        };
    }, []);
    return { user: session?.user ?? null, session, roles, loading };
}
export function isSeller(roles) {
    return roles.includes("seller");
}
