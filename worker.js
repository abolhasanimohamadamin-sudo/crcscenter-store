export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization"
        }
      });
    }

    // صفحه ثبت محصول
    if (url.pathname === "/admin" && request.method === "GET") {
      return new Response(`<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CRCSCENTER | ثبت محصول</title>
<style>
body{font-family:Arial;max-width:500px;margin:30px auto;padding:20px;background:#f7f5ed}
input{box-sizing:border-box;width:100%;padding:13px;margin:7px 0;border:1px solid #ccc;border-radius:8px}
button{width:100%;padding:14px;background:#315b43;color:white;border:0;border-radius:8px;font-size:17px}
</style>
</head>
<body>
<h2>ثبت محصول جدید CRCSCENTER</h2>
<form id="form">
<input id="token" type="password" placeholder="رمز مدیریت" required>
<input id="name" placeholder="نام محصول" required>
<input id="model" placeholder="مدل">
<input id="color" placeholder="رنگ">
<input id="size" placeholder="سایز">
<input id="price" type="number" placeholder="قیمت به تومان" required>
<input id="stock" type="number" placeholder="تعداد موجودی">
<input id="image" placeholder="لینک عکس محصول">
<button type="submit">ثبت محصول</button>
</form>
<p id="message"></p>
<script>
document.getElementById("form").onsubmit = async function(e) {
  e.preventDefault();
  const data = {
    name: document.getElementById("name").value,
    model: document.getElementById("model").value,
    color: document.getElementById("color").value,
    size: document.getElementById("size").value,
    price: Number(document.getElementById("price").value),
    stock: Number(document.getElementById("stock").value || 0),
    image_url: document.getElementById("image").value
  };
  try {
    const r = await fetch("/products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + document.getElementById("token").value
      },
      body: JSON.stringify(data)
    });
    const result = await r.json();
    document.getElementById("message").textContent =
      r.ok ? "محصول با موفقیت ثبت شد" : "خطا: " + (result.error || r.status);
    if (r.ok) document.getElementById("form").reset();
  } catch (error) {
    document.getElementById("message").textContent = "خطا در ارتباط با سرور";
  }
};
</script>
</body>
</html>`, {
        headers: { "Content-Type": "text/html; charset=utf-8" }
      });
    }

    // نمایش محصولات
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

    // ثبت محصول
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

        if (!product.name || !product.price || !Number.isFinite(Number(product.price))) {
          return Response.json(
            { error: "Name and valid price are required" },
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

    return Response.json(
      { error: "Not Found" },
      { status: 404, headers }
    );
  }
};
