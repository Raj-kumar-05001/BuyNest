DO $$ BEGIN
  CREATE TYPE public.payment_status AS ENUM ('pending','processing','paid','failed','cancelled','refunded');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_status public.payment_status NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS payment_error text,
  ADD COLUMN IF NOT EXISTS payment_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_reference text,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz;

-- Existing demo orders were COD placeholders; treat them as paid so history stays sane.
UPDATE public.orders SET payment_status = 'paid', paid_at = created_at WHERE payment_status = 'pending' AND created_at < now() - interval '1 minute';

CREATE OR REPLACE FUNCTION public.settle_order_payment(_order_id uuid, _success boolean, _reference text DEFAULT NULL, _error text DEFAULT NULL)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  o public.orders;
  item record;
  updated integer;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = _order_id FOR UPDATE;
  IF o.id IS NULL THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.buyer_id <> auth.uid() THEN RAISE EXCEPTION 'Not allowed'; END IF;

  IF o.payment_status = 'paid' THEN RETURN o; END IF;
  IF o.payment_status = 'cancelled' THEN RAISE EXCEPTION 'This order was cancelled'; END IF;

  IF NOT _success THEN
    UPDATE public.orders
      SET payment_status = 'failed',
          payment_error = COALESCE(_error, 'Payment failed'),
          payment_attempts = o.payment_attempts + 1,
          updated_at = now()
      WHERE id = _order_id
      RETURNING * INTO o;
    RETURN o;
  END IF;

  -- Reserve stock atomically; abort the whole payment if anything is short.
  FOR item IN SELECT product_id, quantity FROM public.order_items WHERE order_id = _order_id LOOP
    UPDATE public.products
      SET stock = stock - item.quantity
      WHERE id = item.product_id AND stock >= item.quantity;
    GET DIAGNOSTICS updated = ROW_COUNT;
    IF updated = 0 THEN
      RAISE EXCEPTION 'Insufficient stock for one or more items';
    END IF;
  END LOOP;

  UPDATE public.orders
    SET payment_status = 'paid',
        payment_error = NULL,
        payment_reference = _reference,
        payment_attempts = o.payment_attempts + 1,
        paid_at = now(),
        status = 'placed',
        updated_at = now()
    WHERE id = _order_id
    RETURNING * INTO o;
  RETURN o;
END $$;

CREATE OR REPLACE FUNCTION public.cancel_order(_order_id uuid, _reason text DEFAULT NULL)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  o public.orders;
  item record;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = _order_id FOR UPDATE;
  IF o.id IS NULL THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.buyer_id <> auth.uid() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF o.status IN ('shipped','out_for_delivery','delivered') THEN
    RAISE EXCEPTION 'This order has already shipped and can no longer be cancelled';
  END IF;
  IF o.status = 'cancelled' THEN RETURN o; END IF;

  -- Return reserved stock only if it was actually deducted (paid orders).
  IF o.payment_status = 'paid' THEN
    FOR item IN SELECT product_id, quantity FROM public.order_items WHERE order_id = _order_id LOOP
      UPDATE public.products SET stock = stock + item.quantity WHERE id = item.product_id;
    END LOOP;
  END IF;

  UPDATE public.orders
    SET status = 'cancelled',
        payment_status = CASE WHEN o.payment_status = 'paid' THEN 'refunded'::public.payment_status ELSE 'cancelled'::public.payment_status END,
        payment_error = _reason,
        updated_at = now()
    WHERE id = _order_id
    RETURNING * INTO o;
  RETURN o;
END $$;

GRANT EXECUTE ON FUNCTION public.settle_order_payment(uuid, boolean, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_order(uuid, text) TO authenticated;