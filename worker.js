export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/") {
      return new Response("CRCSCENTER STORE API is running", {
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }

    if (url.pathname === "/api/products") {
      const products = await env.DB.prepare(
        "SELECT * FROM products ORDER BY id DESC"
      ).all();

      return Response.json(products);
    }

    return new Response("Not Found", { status: 404 });
  }
};
