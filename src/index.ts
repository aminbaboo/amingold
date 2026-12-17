export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  ADMIN_PIN?: string;
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function computeRates(sell24k: number, buy24k: number, mode: "auto" | "manual", source: string, updated: string) {
  return {
    mode,
    currency: "PKR",
    rate24kTola: Math.round(sell24k),
    buying24kTola: Math.round(buy24k),
    rate22kTola: Math.round((sell24k * 22) / 24),
    rate21kTola: Math.round((sell24k * 21) / 24),
    rate18kTola: Math.round((sell24k * 18) / 24),
    perGram24k: Math.round(sell24k / 11.664),
    source,
    lastUpdated: updated
  };
}

async function getSettingMap(db: D1Database): Promise<Record<string, string>> {
  const { results } = await db.prepare("SELECT key, value FROM settings").all<{ key: string; value: string }>();
  const map: Record<string, string> = {};
  for (const r of results || []) map[r.key] = r.value;
  return map;
}

async function setSetting(db: D1Database, key: string, value: string) {
  await db
    .prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .bind(key, value)
    .run();
}

async function fetchLiveSpotRate(): Promise<{ sell: number; buy: number; source: string } | null> {
  try {
    const res = await fetch("https://api.gold-api.com/price/XAU", {
      headers: { "User-Agent": "AMIN-GOLD-Worker/2.0" }
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { price?: number };
    if (!data.price || typeof data.price !== "number") return null;

    const usdPerTola = (data.price / 31.1034768) * 11.6638038;
    const usdToPkr = 278.5;
    const pkrPerTola = Math.round(usdPerTola * usdToPkr);
    return { sell: pkrPerTola, buy: pkrPerTola - 2000, source: "Live Spot Feed (XAU/USD)" };
  } catch {
    return null;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });

    const requiredPin = env.ADMIN_PIN || "1234";

    try {
      if (url.pathname === "/api/rates" && request.method === "GET") {
        const s = await getSettingMap(env.DB);
        const mode = (url.searchParams.get("mode") || s.rate_mode || "manual") as "auto" | "manual";
        let sell = Number(s.sell_24k_tola || 405500);
        let buy = Number(s.buy_24k_tola || 403500);
        let source = s.rate_source || "AMIN GOLD Manual Rate";
        let updated = s.rate_updated || new Date().toISOString();

        if (mode === "auto") {
          const live = await fetchLiveSpotRate();
          if (live) {
            sell = live.sell;
            buy = live.buy;
            source = live.source;
            updated = new Date().toISOString();
            await setSetting(env.DB, "sell_24k_tola", String(sell));
            await setSetting(env.DB, "buy_24k_tola", String(buy));
            await setSetting(env.DB, "rate_source", source);
            await setSetting(env.DB, "rate_updated", updated);
          }
        }
        return Response.json(computeRates(sell, buy, mode, source, updated), { headers: CORS });
      }

      if (url.pathname === "/api/rates/manual" && request.method === "POST") {
        const body = (await request.json()) as {
          pin?: string;
          mode?: "auto" | "manual";
          rate24kTola?: number;
          buying24kTola?: number;
        };
        if (body.pin !== requiredPin) {
          return Response.json({ error: "Invalid Admin PIN" }, { status: 401, headers: CORS });
        }
        const mode = body.mode || "manual";
        await setSetting(env.DB, "rate_mode", mode);
        const now = new Date().toISOString();

        if (mode === "auto") {
          const live = await fetchLiveSpotRate();
          const sell = live?.sell || Number((await getSettingMap(env.DB)).sell_24k_tola || 405500);
          const buy = live?.buy || sell - 2000;
          const source = live?.source || "Auto Mode (Fallback)";
          await setSetting(env.DB, "sell_24k_tola", String(sell));
          await setSetting(env.DB, "buy_24k_tola", String(buy));
          await setSetting(env.DB, "rate_source", source);
          await setSetting(env.DB, "rate_updated", now);
          return Response.json(computeRates(sell, buy, "auto", source, now), { headers: CORS });
        }

        const sell = Number(body.rate24kTola) || 405500;
        const buy = Number(body.buying24kTola) || sell - 2000;
        await setSetting(env.DB, "sell_24k_tola", String(sell));
        await setSetting(env.DB, "buy_24k_tola", String(buy));
        await setSetting(env.DB, "rate_source", "AMIN GOLD Manual Override");
        await setSetting(env.DB, "rate_updated", now);
        return Response.json(computeRates(sell, buy, "manual", "AMIN GOLD Manual Override", now), { headers: CORS });
      }

      if (url.pathname === "/api/products" && request.method === "GET") {
        const { results } = await env.DB.prepare("SELECT * FROM products ORDER BY id DESC").all();
        return Response.json({ products: results || [] }, { headers: CORS });
      }

      if (url.pathname === "/api/products" && request.method === "POST") {
        const b = (await request.json()) as {
          pin?: string;
          title: string;
          category: string;
          karat: number;
          weight_g: number;
          making_per_g: number;
          status?: string;
          icon?: string;
          image_url?: string;
          description?: string;
        };
        if (b.pin !== requiredPin) return Response.json({ error: "Invalid Admin PIN" }, { status: 401, headers: CORS });
        if (!b.title || !b.category) return Response.json({ error: "Title and category required" }, { status: 400, headers: CORS });

        await env.DB.prepare(
          "INSERT INTO products (title, category, karat, weight_g, making_per_g, status, icon, image_url, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )
          .bind(
            b.title,
            b.category,
            Number(b.karat) || 21,
            Number(b.weight_g) || 1,
            Number(b.making_per_g) || 0,
            b.status || "Ready to ship",
            b.icon || "💍",
            b.image_url || "",
            b.description || ""
          )
          .run();
        return Response.json({ success: true }, { headers: CORS });
      }

      if (url.pathname.startsWith("/api/products/") && request.method === "DELETE") {
        const id = Number(url.pathname.split("/").pop());
        const pin = url.searchParams.get("pin") || "";
        if (pin !== requiredPin) return Response.json({ error: "Invalid Admin PIN" }, { status: 401, headers: CORS });
        await env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id).run();
        return Response.json({ success: true }, { headers: CORS });
      }

      if (url.pathname === "/api/order" && request.method === "POST") {
        const o = (await request.json()) as {
          customerName: string;
          phone: string;
          city: string;
          address: string;
          paymentMethod: string;
          items: any[];
          total: number;
        };
        const orderId = "AG-" + Math.floor(100000 + Math.random() * 900000);
        await env.DB.prepare(
          "INSERT INTO orders (id, customer_name, phone, city, address, payment_method, items_json, total_pkr) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        )
          .bind(orderId, o.customerName, o.phone, o.city, o.address, o.paymentMethod, JSON.stringify(o.items), Math.round(o.total))
          .run();
        return Response.json({ success: true, orderId }, { headers: CORS });
      }

      if (url.pathname === "/api/contact" && request.method === "POST") {
        const c = (await request.json()) as {
          name: string;
          email: string;
          phone?: string;
          subject: string;
          message: string;
        };
        if (!c.name || !c.email || !c.message) {
          return Response.json({ error: "Name, email, and message are required." }, { status: 400, headers: CORS });
        }
        await env.DB.prepare(
          "INSERT INTO inquiries (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)"
        )
          .bind(c.name, c.email, c.phone || "", c.subject || "General Inquiry", c.message)
          .run();
        return Response.json({ success: true, message: "Thank you. Your inquiry has been received." }, { headers: CORS });
      }

      return env.ASSETS.fetch(request);
    } catch (err: any) {
      return Response.json({ error: err?.message || "Server Error" }, { status: 500, headers: CORS });
    }
  }
};
