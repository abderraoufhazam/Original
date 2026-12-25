-- S4-26.1 — Visibility toggles per LOT for contact/social buttons.
-- STAGING/PRODUCTION deploy SQL (additive + function replacement). Default TRUE keeps existing lots showing their buttons.
BEGIN;

ALTER TABLE public.qr_codes ADD COLUMN IF NOT EXISTS show_whatsapp boolean NOT NULL DEFAULT true;
ALTER TABLE public.qr_codes ADD COLUMN IF NOT EXISTS show_website_url boolean NOT NULL DEFAULT true;
ALTER TABLE public.qr_codes ADD COLUMN IF NOT EXISTS show_reorder_url boolean NOT NULL DEFAULT true;
ALTER TABLE public.qr_codes ADD COLUMN IF NOT EXISTS show_instagram boolean NOT NULL DEFAULT true;
ALTER TABLE public.qr_codes ADD COLUMN IF NOT EXISTS show_facebook boolean NOT NULL DEFAULT true;
ALTER TABLE public.qr_codes ADD COLUMN IF NOT EXISTS show_tiktok boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.verify_code_v3(p_code_hash text, p_plaintext_code text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $function$
DECLARE
  v_result jsonb;
  v_row qr_codes%ROWTYPE;
  v_b brands%ROWTYPE;
BEGIN
  v_result := public.verify_code_v2(p_code_hash, p_plaintext_code);
  IF v_result IS NULL OR v_result->>'status' IS DISTINCT FROM 'ORIGINAL' THEN
    RETURN v_result;
  END IF;

  SELECT * INTO v_row FROM public.qr_codes WHERE secret_code_hash = p_code_hash LIMIT 1;

  v_result := jsonb_set(v_result, '{is_shop_lot}', COALESCE(to_jsonb(v_row.is_shop_lot), 'false'::jsonb));
  IF v_row.shop_name IS NOT NULL THEN
    v_result := jsonb_set(v_result, '{shop_name}', COALESCE(to_jsonb(v_row.shop_name), 'null'::jsonb));
  END IF;

  v_result := jsonb_set(v_result, '{product,logo_url}', COALESCE(to_jsonb(v_row.logo_url), 'null'::jsonb));
  v_result := jsonb_set(v_result, '{product,whatsapp}', CASE WHEN v_row.show_whatsapp THEN COALESCE(to_jsonb(v_row.whatsapp), 'null'::jsonb) ELSE 'null'::jsonb END);
  v_result := jsonb_set(v_result, '{product,website_url}', CASE WHEN v_row.show_website_url THEN COALESCE(to_jsonb(v_row.website_url), 'null'::jsonb) ELSE 'null'::jsonb END);
  v_result := jsonb_set(v_result, '{product,reorder_url}', CASE WHEN v_row.show_reorder_url THEN COALESCE(to_jsonb(v_row.reorder_url), 'null'::jsonb) ELSE 'null'::jsonb END);
  v_result := jsonb_set(v_result, '{product,instagram_url}', CASE WHEN v_row.show_instagram THEN COALESCE(to_jsonb(v_row.instagram_url), 'null'::jsonb) ELSE 'null'::jsonb END);
  v_result := jsonb_set(v_result, '{product,facebook_url}', CASE WHEN v_row.show_facebook THEN COALESCE(to_jsonb(v_row.facebook_url), 'null'::jsonb) ELSE 'null'::jsonb END);
  v_result := jsonb_set(v_result, '{product,tiktok_url}', CASE WHEN v_row.show_tiktok THEN COALESCE(to_jsonb(v_row.tiktok_url), 'null'::jsonb) ELSE 'null'::jsonb END);

  IF v_row.user_id IS NOT NULL THEN
    SELECT * INTO v_b FROM public.brands WHERE user_id = v_row.user_id;
    IF FOUND THEN
      v_result := jsonb_set(v_result, '{product,thank_you_ar}', COALESCE(to_jsonb(v_b.thank_you_ar), 'null'::jsonb));
      v_result := jsonb_set(v_result, '{product,thank_you_fr}', COALESCE(to_jsonb(v_b.thank_you_fr), 'null'::jsonb));
      v_result := jsonb_set(v_result, '{product,thank_you_en}', COALESCE(to_jsonb(v_b.thank_you_en), 'null'::jsonb));
    END IF;
  END IF;

  RETURN v_result;
END $function$;
REVOKE ALL ON FUNCTION public.verify_code_v3(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_code_v3(text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.verify_status_readonly(p_code_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $function$
DECLARE
  v_row qr_codes%ROWTYPE;
  v_b brands%ROWTYPE;
  v_result jsonb;
BEGIN
  SELECT * INTO v_row FROM public.qr_codes WHERE secret_code_hash = p_code_hash LIMIT 1;
  IF v_row.id IS NULL THEN
    RETURN jsonb_build_object('status', 'NOT_FOUND');
  END IF;

  v_result := jsonb_build_object(
    'status', v_row.secret_status,
    'product', jsonb_build_object(
      'brand', v_row.brand,
      'product_name', v_row.product_name,
      'reference', v_row.reference,
      'lot', v_row.lot,
      'manufacture_date', v_row.manufacture_date,
      'expiry_date', v_row.expiry_date,
      'product_image', v_row.product_image,
      'description', v_row.description,
      'logo_url', v_row.logo_url,
      'instagram_url', CASE WHEN v_row.show_instagram THEN v_row.instagram_url ELSE NULL END,
      'facebook_url', CASE WHEN v_row.show_facebook THEN v_row.facebook_url ELSE NULL END,
      'tiktok_url', CASE WHEN v_row.show_tiktok THEN v_row.tiktok_url ELSE NULL END,
      'whatsapp', CASE WHEN v_row.show_whatsapp THEN v_row.whatsapp ELSE NULL END,
      'website_url', CASE WHEN v_row.show_website_url THEN v_row.website_url ELSE NULL END,
      'reorder_url', CASE WHEN v_row.show_reorder_url THEN v_row.reorder_url ELSE NULL END
    )
  );

  IF v_row.user_id IS NOT NULL THEN
    SELECT * INTO v_b FROM public.brands WHERE user_id = v_row.user_id;
    IF FOUND THEN
      v_result := jsonb_set(v_result, '{product,thank_you_ar}', COALESCE(to_jsonb(v_b.thank_you_ar), 'null'::jsonb));
      v_result := jsonb_set(v_result, '{product,thank_you_fr}', COALESCE(to_jsonb(v_b.thank_you_fr), 'null'::jsonb));
      v_result := jsonb_set(v_result, '{product,thank_you_en}', COALESCE(to_jsonb(v_b.thank_you_en), 'null'::jsonb));
    END IF;
  END IF;

  RETURN v_result;
END $function$;
REVOKE ALL ON FUNCTION public.verify_status_readonly(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_status_readonly(text) TO service_role;

COMMIT;
