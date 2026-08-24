const FUTURES_BASE = "https://fapi.binance.com";

async function sign(params: Record<string, string>, secret: string): Promise<string> {
  const query = new URLSearchParams(params).toString();
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(query));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function binanceGet(
  path: string,
  apiKey: string,
  apiSecret: string,
  extraParams: Record<string, string> = {}
) {
  const params: Record<string, string> = {
    timestamp: Date.now().toString(),
    recvWindow: "5000",
    ...extraParams,
  };
  params.signature = await sign(params, apiSecret);

  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${FUTURES_BASE}${path}?${query}`, {
    headers: { "X-MBX-APIKEY": apiKey },
  });

  const body = await res.json();
  if (!res.ok) {
    return {
      error: body.msg || `Binance API error ${res.status}`,
      code: body.code,
    };
  }
  return { data: body };
}

Deno.serve(async (req) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, apikey",
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, apiKey, apiSecret } = await req.json();

    if (!apiKey || !apiSecret) {
      return new Response(
        JSON.stringify({ error: "Missing API key or secret" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    let result: any;

    switch (action) {
      case "validate": {
        result = await binanceGet("/fapi/v2/account", apiKey, apiSecret);
        if (result.error) {
          return new Response(
            JSON.stringify({ valid: false, error: result.error }),
            {
              headers: {
                ...corsHeaders,
                "Content-Type": "application/json",
              },
            }
          );
        }
        return new Response(JSON.stringify({ valid: true }), {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        });
      }

      case "account": {
        result = await binanceGet("/fapi/v2/account", apiKey, apiSecret);
        if (result.error) {
          return new Response(JSON.stringify({ error: result.error }), {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          });
        }
        const account = result.data;
        const usdtAsset = (account.assets || []).find(
          (a: any) => a.asset === "USDT"
        );
        const positions = (account.positions || []).filter(
          (p: any) => parseFloat(p.positionAmt) !== 0
        );

        const totalMargin = positions.reduce(
          (sum: number, p: any) =>
            sum + parseFloat(p.initialMargin || "0"),
          0
        );
        const unrealizedPnl = positions.reduce(
          (sum: number, p: any) =>
            sum + parseFloat(p.unrealizedProfit || "0"),
          0
        );

        const walletBalance = parseFloat(
          usdtAsset?.walletBalance || "0"
        );

        return new Response(
          JSON.stringify({
            equity: walletBalance + unrealizedPnl,
            availableBalance: parseFloat(
              usdtAsset?.availableBalance || "0"
            ),
            totalMargin,
            unrealizedPnl,
            totalWalletBalance: walletBalance,
          }),
          {
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      case "positions": {
        result = await binanceGet(
          "/fapi/v2/positionRisk",
          apiKey,
          apiSecret
        );
        if (result.error) {
          return new Response(JSON.stringify({ error: result.error }), {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          });
        }
        const openPositions = (result.data || [])
          .filter((p: any) => parseFloat(p.positionAmt) !== 0)
          .map((p: any) => {
            const amt = parseFloat(p.positionAmt);
            const mark = parseFloat(p.markPrice);
            const leverage = parseInt(p.leverage || "1");
            const notional = Math.abs(amt) * mark;
            return {
              symbol: p.symbol,
              side: amt > 0 ? "LONG" : "SHORT",
              notional,
              leverage,
              marginUsed: notional / leverage,
              entryPrice: parseFloat(p.entryPrice),
              markPrice: mark,
              unrealizedPnl: parseFloat(
                p.unRealizedProfit || "0"
              ),
              liquidationPrice: parseFloat(
                p.liquidationPrice || "0"
              ),
              stopLossPrice: null,
            };
          });

        return new Response(
          JSON.stringify({ positions: openPositions }),
          {
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      default:
        return new Response(
          JSON.stringify({
            error: `Unknown action: ${action}`,
          }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
    }
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
