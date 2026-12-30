// Supabase Edge Function: paypal-pay (PayPal REST API v2 Orders)
// Public Financial Donations (PayPal, Visa, Mastercard) for iBOY Care Uganda
// Secrets: PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_ENV ('sandbox' | 'live')

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const VALID_CAUSES = new Set(['general_relief', 'child_support', 'hunger_relief', 'disability_aid']);

function getPayPalBaseUrl(): string {
  const env = (Deno.env.get('PAYPAL_ENV') || 'sandbox').toLowerCase();
  return env === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';
}

async function getPayPalAccessToken(baseUrl: string, clientId: string, clientSecret: string): Promise<string> {
  const auth = btoa(`${clientId}:${clientSecret}`);
  const res = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  const json = await res.json();
  if (!json.access_token) {
    throw new Error(json.error_description || 'Failed to authenticate with PayPal.');
  }
  return json.access_token;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const clientId = Deno.env.get('PAYPAL_CLIENT_ID');
    const clientSecret = Deno.env.get('PAYPAL_CLIENT_SECRET');
    if (!clientId || !clientSecret) {
      return new Response(
        JSON.stringify({ error: 'PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET are not configured in Supabase secrets.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const baseUrl = getPayPalBaseUrl();
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json().catch(() => ({}));
    const { action } = body;

    if (action === 'donate-initiate') {
      const { amountUsd, cause, districtCode, donorName, donorEmail, message, redirectUrl } = body;
      const amount = Math.max(1, Number(amountUsd) || 0);
      if (amount < 1) {
        return new Response(JSON.stringify({ error: 'Minimum donation is $1 USD.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const normalizedCause = VALID_CAUSES.has(cause) ? cause : 'general_relief';

      const { data: donation, error: donErr } = await supabase
        .from('financial_donations')
        .insert({
          donor_name: (donorName || '').trim() || 'Anonymous Supporter',
          donor_email: (donorEmail || '').trim() || null,
          cause: normalizedCause,
          district_code: districtCode || null,
          amount_usd: amount,
          message: (message || '').trim() || null,
          status: 'pending',
        })
        .select('*')
        .single();

      if (donErr || !donation) {
        return new Response(JSON.stringify({ error: donErr?.message || 'Could not record donation.' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const token = await getPayPalAccessToken(baseUrl, clientId, clientSecret);
      const separator = redirectUrl.includes('?') ? '&' : '?';
      const baseRedirect = `${redirectUrl}${separator}donation_id=${donation.id}`;

      const orderRes = await fetch(`${baseUrl}/v2/checkout/orders`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [
            {
              reference_id: donation.id,
              description: `iBOY Care Uganda (${normalizedCause.replace('_', ' ')})`,
              amount: { currency_code: 'USD', value: amount.toFixed(2) },
            },
          ],
          application_context: {
            brand_name: 'iBOY Care',
            user_action: 'PAY_NOW',
            return_url: `${baseRedirect}&paypal_status=success`,
            cancel_url: `${baseRedirect}&paypal_status=cancelled`,
          },
        }),
      });

      const orderJson = await orderRes.json();
      const approveLink = orderJson.links?.find((l: { rel: string; href: string }) => l.rel === 'approve')?.href;

      if (!approveLink) {
        return new Response(
          JSON.stringify({ error: orderJson.message || 'Failed to create PayPal donation order.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(JSON.stringify({ link: approveLink, orderId: orderJson.id, donationId: donation.id }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'donate-verify') {
      const { orderId, donationId } = body;
      if (!orderId || !donationId) {
        return new Response(JSON.stringify({ error: 'Missing orderId or donationId.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const token = await getPayPalAccessToken(baseUrl, clientId, clientSecret);
      const captureRes = await fetch(`${baseUrl}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const captureJson = await captureRes.json();

      if (captureJson.status !== 'COMPLETED') {
        return new Response(
          JSON.stringify({ verified: false, status: captureJson.status || 'FAILED' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const captureId = captureJson.purchase_units?.[0]?.payments?.captures?.[0]?.id || orderId;
      const now = new Date().toISOString();

      const { data: updatedDonation } = await supabase
        .from('financial_donations')
        .update({
          status: 'completed',
          payment_reference: String(captureId),
          completed_at: now,
        })
        .eq('id', donationId)
        .select('*')
        .single();

      // Optional email receipt via Resend when RESEND_API_KEY is configured
      const resendKey = Deno.env.get('RESEND_API_KEY');
      const resendFrom = Deno.env.get('RESEND_FROM_EMAIL') || 'iBOY Care <onboarding@resend.dev>';
      let emailSent = false;
      if (resendKey && updatedDonation?.donor_email) {
        try {
          const emailRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: resendFrom,
              to: [updatedDonation.donor_email],
              subject: `Thank you for your $${Number(updatedDonation.amount_usd).toFixed(2)} gift to iBOY Care Uganda`,
              html: `
                <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
                  <h2 style="color:#047857;margin-top:0;">iBOY Care — Official Impact Receipt</h2>
                  <p>Dear ${updatedDonation.donor_name || 'Supporter'},</p>
                  <p>Thank you for standing with vulnerable children, hunger-stricken families, and persons with disabilities in Uganda.</p>
                  <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
                    <tr><td style="padding:6px 0;color:#64748b;">Amount</td><td style="font-weight:bold;">$${Number(updatedDonation.amount_usd).toFixed(2)} USD</td></tr>
                    <tr><td style="padding:6px 0;color:#64748b;">Cause</td><td>${String(updatedDonation.cause || 'general_relief').replace('_', ' ')}</td></tr>
                    <tr><td style="padding:6px 0;color:#64748b;">PayPal Reference</td><td style="font-family:monospace;">${captureId}</td></tr>
                    <tr><td style="padding:6px 0;color:#64748b;">Date</td><td>${new Date(now).toUTCString()}</td></tr>
                  </table>
                  <p style="font-size:12px;color:#64748b;">iBOY Care Uganda • https://iboytechnologies.me/iBOY-Care/</p>
                </div>
              `,
            }),
          });
          emailSent = emailRes.ok;
        } catch {
          emailSent = false;
        }
      }

      return new Response(
        JSON.stringify({
          verified: true,
          reference: captureId,
          emailSent,
          receipt: updatedDonation
            ? {
                id: updatedDonation.id,
                donorName: updatedDonation.donor_name,
                donorEmail: updatedDonation.donor_email,
                amountUsd: updatedDonation.amount_usd,
                cause: updatedDonation.cause,
                districtCode: updatedDonation.district_code,
                reference: captureId,
                completedAt: now,
              }
            : null,
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
