export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = request.method;

    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    };

    const json = (data, status = 200) =>
      new Response(JSON.stringify(data), { status, headers });

    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (path === "/") {
      return json({
        message: "CRCSCENTER STORE API is running"
      });
    }

    if (path === "/products" && method === "GET") {
      try {
        const result = await env.DB
          .prepare("SELECT * FROM products ORDER BY id DESC")
          .all();

        return json(result.results || []);
      } catch (error) {
        return json({
          error: "Database error",
          details: error.message
        }, 500);
      }
    }

    if (path === "/products" && method === "POST") {
      try {
        const auth = request.headers.get("Authorization") || "";
        const token = auth.startsWith("Bearer ")
          ? auth.slice(7)
          : "";

        if (!env.ADMIN_TOKEN || token !== env.ADMIN_TOKEN) {
          return json({ error: "Unauthorized" }, 401);
        }

        const data = await request.json();

        const name = String(data.name || "").trim();
        const model = String(data.model || "").trim();
        const color = String(data.color || "").trim();
        const size = String(data.size || "").trim();
        const price = Number(data.price);
        const stock = Number(data.stock);
        const image_url = String(data.image_url || "").trim();

        if (!name || !Number.isFinite(price) ||
            price <= 0 || !Number.isInteger(stock) || stock < 0) {
          return json({ error: "Invalid product information" }, 400);
        }

        const result = await env.DB.prepare(`
          INSERT INTO products
          (name, model, color, size, price, stock, image_url)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).bind(
          name, model, color, size, price, stock, image_url || null
        ).run();

        return json({
          success: true,
          message: "محصول با موفقیت ثبت شد",
          id: result.meta.last_row_id
        });
      } catch (error) {
        return json({
          error: "Could not save product",
          details: error.message
        }, 500);
      }
    }

    if (path === "/admin" && method === "GET") {
      const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>مدیریت محصولات CRCSCENTER</title>
<style>
body{font-family:Tahoma,Arial;background:#f4f3ec;padding:18px;color:#243b2b}
main{max-width:480px;margin:20px auto;background:white;padding:22px;border-radius:14px}
h2{text-align:center}
input{width:100%;box-sizing:border-box;padding:13px;margin:7px 0 14px;border:1px solid #ccc;border-radius:8px;font-size:16px}
button{width:100%;padding:14px;background:#315b3c;color:white;border:0;border-radius:8px;font-size:17px}
#message{margin-top:15px;text-align:center}
</style>
</head>
<body>
<main>
<h2>پنل مدیریت CRCSCENTER</h2>
<form id="productForm">
<label>رمز مدیریت</label>
<input id="token" type="password" required>
<label>نام محصول</label>
<input id="name" required>
<label>مدل</label>
<input id="model">
<label>رنگ</label>
<input id="color">
<label>سایز</label>
<input id="size">
<label>قیمت به تومان</label>
<input id="price" type="number" min="1" required>
<label>تعداد موجودی</label>
<input id="stock" type="number" min="0" required>
<label>لینک عکس محصول (اختیاری)</label>
<input id="image_url" type="url">
<button type="submit">ثبت محصول</button>
</form>
<div id="message"></div>
</main>
<script>
document.getElementById("productForm").addEventListener("submit", async function(e){
  e.preventDefault();
  const message = document.getElementById("message");
  message.textContent = "در حال ثبت محصول...";
  const data = {
    name: document.getElementById("name").value,
    model: document.getElementById("model").value,
    color: document.getElementById("color").value,
    size: document.getElementById("size").value,
    price: Number(document.getElementById("price").value),
    stock: Number(document.getElementById("stock").value),
    image_url: document.getElementById("image_url").value
  };
  try {
    const response = await fetch("/products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + document.getElementById("token").value
      },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    message.textContent = response.ok
      ? "محصول با موفقیت ثبت شد. شناسه: " + result.id
      : "خطا: " + (result.error || "ثبت محصول انجام نشد");
    if (response.ok) {
      document.getElementById("productForm").reset();
    }
  } catch (error) {
    message.textContent = "ارتباط با سرور برقرار نشد.";
  }
});
</script>
</body>
</html>`;

      return new Response(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8"
        }
      });
    }

    // Telegram setup page
    if (path === "/telegram/setup" && method === "GET") {
      return new Response(`<!DOCTYPE html>
<html lang="fa" dir="rtl">
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>اتصال ربات تلگرام</title>
<body style="font-family:Tahoma;max-width:420px;margin:40px auto;padding:20px">
<h3>اتصال ربات CRCSCENTER</h3>
<form method="POST">
<label>رمز مدیریت</label>
<input name="admin_token" type="password" required style="width:100%;padding:12px;box-sizing:border-box;margin:10px 0">
<button style="padding:12px;width:100%">فعال‌سازی ربات</button>
</form>
</body></html>`, {
        headers: { "Content-Type": "text/html; charset=utf-8" }
      });
    }

    if (path === "/telegram/setup" && method === "POST") {
      try {
        const form = await request.formData();
        if (form.get("admin_token") !== env.ADMIN_TOKEN) {
          return new Response("رمز مدیریت اشتباه است", { status: 401 });
        }

        if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_WEBHOOK_SECRET) {
        return new Response(
  "وضعیت بررسی: BOT_TOKEN=" +
  (env.TELEGRAM_BOT_TOKEN ? "OK" : "MISSING") +
  " | WEBHOOK_SECRET=" +
  (env.TELEGRAM_WEBHOOK_SECRET ? "OK" : "MISSING"),
  { status: 500 }
);
        }

        const webhookUrl = new URL("/telegram/webhook", url.origin).toString();

        const result = await fetch(
          `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/setWebhook`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              url: webhookUrl,
              secret_token: env.TELEGRAM_WEBHOOK_SECRET
            })
          }
        );

        const data = await result.json();
        return new Response(
          data.ok ? "ربات تلگرام با موفقیت متصل شد." : "خطا در اتصال: " + JSON.stringify(data),
          { headers: { "Content-Type": "text/plain; charset=utf-8" } }
        );
      } catch (error) {
        return new Response("خطا: " + error.message, { status: 500 });
      }
    }

    if (path === "/telegram/webhook" && method === "POST") {
      try {
        const secret = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
        if (!env.TELEGRAM_WEBHOOK_SECRET ||
            secret !== env.TELEGRAM_WEBHOOK_SECRET) {
          return json({ error: "Unauthorized" }, 401);
        }

        const update = await request.json();
        const message = update.message;
        if (!message || !message.chat) return json({ ok: true });

        const chatId = message.chat.id;
        const text = String(message.text || "").trim();
        let reply = "سلام! به فروشگاه CRCSCENTER خوش آمدید.\nبرای مشاهده محصولات، دستور /products را ارسال کنید.";

        if (text === "/products") {
          const result = await env.DB
            .prepare("SELECT name, model, color, size, price, stock FROM products ORDER BY id DESC")
            .all();

          const products = result.results || [];
          reply = products.length
            ? "محصولات موجود CRCSCENTER:\n\n" + products.map((p, i) =>
                `${i + 1}. ${p.name}\nمدل: ${p.model || "-"}\nرنگ: ${p.color || "-"}\nسایز: ${p.size || "-"}\nقیمت: ${Number(p.price).toLocaleString("en-US")} تومان\nموجودی: ${p.stock}`
              ).join("\n\n")
            : "در حال حاضر محصولی ثبت نشده است.";
        } else if (text !== "/start") {
          reply = "برای دیدن محصولات، دستور /products را ارسال کنید.";
        }

        await fetch(
          `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: chatId,
              text: reply
            })
          }
        );

        return json({ ok: true });
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }

    return json({ error: "Not Found" }, 404);
  }
};

