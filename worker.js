export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/products" && request.method === "GET") {
      const { results } = await env.DB
        .prepare("SELECT * FROM products ORDER BY id DESC")
        .all();

      return Response.json(results);
    }

    return Response.json({
      message: "CRCSCENTER Store API is running"
    });
  }
};
