import { onRequestPost } from "./functions/api/tutor.js";

export default {
  async fetch(request, env, context) {
    const url = new URL(request.url);
    if (url.pathname === "/api/tutor" && request.method === "POST") {
      return onRequestPost({ request, env, context });
    }
    return env.ASSETS.fetch(request);
  }
};
