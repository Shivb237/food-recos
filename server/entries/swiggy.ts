import { swiggyRoutes } from "../routes";

// One Vercel function for every /api/swiggy/* route (vercel.json rewrites them here with ?action=<name>).
const handler = (req: Request) => {
  const url = new URL(req.url);
  const action = url.searchParams.get("action") ?? url.pathname.split("/").pop();
  const route = swiggyRoutes[`/api/swiggy/${action}`];
  return route ? route(req) : new Response("Not found", { status: 404 });
};
export default { fetch: handler };
