export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/" && request.method === "GET") {
      return Response.json({
        message: "CRCSCENTER STORE API is running"
      });
    }

    if (url.pathname === "/products" && request.method === "GET") {
      const { results } = await env.DB
        .prepare("SELECT * FROM products ORDER BY id DESC")
        .all();

      return Response.json(results);
    }

    return new Response("Not Found", { status: 404 });
  }
};
// CRCSCENTER build test
