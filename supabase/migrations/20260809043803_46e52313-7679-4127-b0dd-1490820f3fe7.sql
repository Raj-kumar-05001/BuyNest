CREATE OR REPLACE FUNCTION public.is_order_buyer(_order_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.orders o WHERE o.id = _order_id AND o.buyer_id = auth.uid())
$$;

CREATE OR REPLACE FUNCTION public.is_order_seller(_order_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.order_items oi WHERE oi.order_id = _order_id AND oi.seller_id = auth.uid())
$$;

REVOKE ALL ON FUNCTION public.is_order_buyer(uuid) FROM public;
REVOKE ALL ON FUNCTION public.is_order_seller(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.is_order_buyer(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_order_seller(uuid) TO authenticated;

DROP POLICY IF EXISTS "buyer/seller reads orders" ON public.orders;
DROP POLICY IF EXISTS "seller updates status on own items" ON public.orders;
DROP POLICY IF EXISTS "buyer inserts own orders" ON public.orders;

CREATE POLICY "buyer inserts own orders" ON public.orders
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "buyer or seller reads orders" ON public.orders
  FOR SELECT TO authenticated
  USING (auth.uid() = buyer_id OR public.is_order_seller(id));

CREATE POLICY "seller updates status on own items" ON public.orders
  FOR UPDATE TO authenticated
  USING (public.is_order_seller(id))
  WITH CHECK (public.is_order_seller(id));

DROP POLICY IF EXISTS "read items on own orders" ON public.order_items;
DROP POLICY IF EXISTS "insert items on own orders" ON public.order_items;

CREATE POLICY "insert items on own orders" ON public.order_items
  FOR INSERT TO authenticated WITH CHECK (public.is_order_buyer(order_id));

CREATE POLICY "read items on own orders" ON public.order_items
  FOR SELECT TO authenticated
  USING (seller_id = auth.uid() OR public.is_order_buyer(order_id));

DROP POLICY IF EXISTS "read status of visible orders" ON public.order_status_history;
DROP POLICY IF EXISTS "seller/buyer add status" ON public.order_status_history;

CREATE POLICY "read status of visible orders" ON public.order_status_history
  FOR SELECT TO authenticated
  USING (public.is_order_buyer(order_id) OR public.is_order_seller(order_id));

CREATE POLICY "buyer or seller adds status" ON public.order_status_history
  FOR INSERT TO authenticated
  WITH CHECK (public.is_order_buyer(order_id) OR public.is_order_seller(order_id));