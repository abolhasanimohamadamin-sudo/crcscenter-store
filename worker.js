export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization"
        }
      });
    }

    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*"
    };

    if (url.pathname === "/" && request.method === "GET") {
      return Response.json({
        message: "CRCSCENTER STORE API is running"
      }, { headers });
    }

    if (url.pathname === "/products" && request.method === "GET") {
      const { results } = await env.DB
        .prepare("SELECT * FROM products ORDER BY id DESC")
        .all();

      return Response.json(results, { headers });
    }

    if (url.pathname === "/products" && request.method === "POST") {
      if (!env.ADMIN_TOKEN) {
        return Response.json(
          { error: "Admin token is not configured" },
          { status: 503, headers }
        );
      }

      if (request.headers.get("Authorization") !== `Bearer ${env.ADMIN_TOKEN}`) {
        return Response.json(
          { error: "Unauthorized" },
          { status: 401, headers }
        );
      }

      try {
        const product = await request.json();

        if (!product.name || !product.price) {
          return Response.json(
            { error: "Name and price are required" },
            { status: 400, headers }
          );
        }

        const result = await env.DB.prepare(
          `INSERT INTO products
          (name, model, color, size, price, stock, image_url)
          VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          product.name,
          product.model || null,
          product.color || null,
          product.size || null,
          Number(product.price),
          Number(product.stock || 0),
          product.image_url || null
        ).run();

        return Response.json({
          success: true,
          product_id: result.meta.last_row_id
        }, { headers });

      } catch (error) {
        return Response.json(
          { error: "Invalid product data" },
          { status: 400, headers }
        );
      }
    }
if (url.pathname === "/admin" && request.method === "GET") {
  return new Response("<h1>CRCSCENTER</h1><p>صفحه مدیریت فعال است.</p>", {
    headers: { "Content-Type": "text/html; charset=utf-8" }
  });
}
    return Response.json(
      { error: "Not Found" },
      { status: 404, headers }
    );
  }
};
