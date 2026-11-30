import { rateLimit } from "@/lib/api/ratelimit";
import { createFileRoute } from "@tanstack/react-router";
import { corsHeaders } from "./-utils";

export const Route = createFileRoute("/api/downloadBeatmap")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!rateLimit(request)) {
          return new Response("Too many requests. Slow down!", {
            status: 429,
            headers: corsHeaders,
          });
        }

        const requestUrl = new URL(request.url);

        const destinationUrl = requestUrl.searchParams.get("destinationUrl");

        if (!destinationUrl) {
          return Response.json(
            { error: 'Missing "destinationUrl" query parameter.' },
            { status: 400, headers: corsHeaders },
          );
        }

        try {
          // Server-side fetch sends no User-Agent by default, and some providers (catboy.best) reject requests without one.
          // Name the site making the request so providers can tell mirrors apart.
          // SITE_URL overrides the origin for deployments behind a reverse proxy that doesn't forward the Host header.
          const siteUrl = process.env.SITE_URL || requestUrl.origin;
          const proxyResponse = await fetch(destinationUrl, {
            method: "GET",
            headers: {
              "User-Agent": `WebOsuMania (+${siteUrl}; https://github.com/HecticKiwi/Web-Osu-Mania)`,
            },
          });

          if (!proxyResponse.ok) {
            console.error(
              `[downloadBeatmap] ${destinationUrl} -> ${proxyResponse.status} ${proxyResponse.statusText}`,
            );

            // Pass the provider's status through so the client can show
            // the matching error message (404, 429, etc.)
            const headers = new Headers(corsHeaders);
            const retryAfter = proxyResponse.headers.get("Retry-After");
            if (retryAfter) headers.set("Retry-After", retryAfter);

            return Response.json(
              {
                error: `Proxy fetch failed - ${proxyResponse.status} ${proxyResponse.statusText}`,
              },
              { status: proxyResponse.status, headers },
            );
          }

          const headers = new Headers(corsHeaders);
          for (const key of ["Content-Type", "Content-Disposition"]) {
            const value = proxyResponse.headers.get(key);
            if (value) headers.set(key, value);
          }

          return new Response(proxyResponse.body, {
            status: proxyResponse.status,
            headers,
          });
        } catch (error: any) {
          console.error(`[downloadBeatmap] ${destinationUrl}:`, error);
          return Response.json(
            {
              error: `Proxy fetch failed - ${error.message}`,
            },
            { status: 500, headers: corsHeaders },
          );
        }
      },
    },
  },
});
