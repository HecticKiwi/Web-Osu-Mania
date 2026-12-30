import { rateLimit } from "@/lib/api/ratelimit";
import type { BeatmapSet } from "@/lib/osuApi";
import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";
import { OsuApiError } from "./-osuApiError";
import {
  corsHeaders,
  getAccessToken,
  getOsuApiErrorResponse,
  getRateLimitMessage,
  osuApiUrl,
  trimBeatmapSet,
} from "./-utils";

export const Route = createFileRoute("/api/getBeatmap")({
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

        const beatmapSetId = requestUrl.searchParams.get("beatmapSetId");

        if (!beatmapSetId) {
          throw new Error("URL missing beatmapSetId");
        }

        const BEATMAP_SET_DATA = env.BEATMAP_SET_DATA;
        const cachedData = await BEATMAP_SET_DATA.get(beatmapSetId);

        if (cachedData) {
          return new Response(cachedData, {
            headers: {
              "Content-Type": "application/json",
              "Cache-Control": "public, max-age=86400",
              ...corsHeaders,
            },
          });
        }

        const blockedUntil = await env.OSU_API.get("blocked_until");
        if (blockedUntil && Date.now() / 1000 < Number(blockedUntil)) {
          const secondsLeft = Math.ceil(
            Number(blockedUntil) - Date.now() / 1000,
          );
          const message = getRateLimitMessage();

          console.log({ secondsLeft });

          return new Response(message, {
            status: 429,
            statusText: message,
            ...corsHeaders,
          });
        }

        try {
          const accessToken = await getAccessToken();

          const url = `${osuApiUrl}/api/v2/beatmapsets/${beatmapSetId}`;

          const response = await fetch(url, {
            method: "GET",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "X-Proxy-Key": env.OSU_API_PROXY_KEY,
            },
          });

          if (!response.ok) {
            throw new OsuApiError(
              response.status,
              response.headers.get("Retry-After"),
            );
          }

          console.log({
            "X-RateLimit-Remaining":
              Number(response.headers.get("X-RateLimit-Remaining")) - 1140,
          });

          const data: BeatmapSet = await response.json();

          const trimmedData = trimBeatmapSet(data);

          await BEATMAP_SET_DATA.put(
            beatmapSetId,
            JSON.stringify(trimmedData),
            {
              expirationTtl: 86400, // 24 hours
            },
          );

          return Response.json(trimmedData, {
            headers: {
              "Content-Type": "application/json",
              "Cache-Control": "public, max-age=3600",
              ...corsHeaders,
            },
          });
        } catch (error: any) {
          if (error instanceof OsuApiError) {
            return getOsuApiErrorResponse(error);
          }

          throw error;
        }
      },
    },
  },
});
