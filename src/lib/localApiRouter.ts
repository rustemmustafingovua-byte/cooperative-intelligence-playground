import {
  aiBrainstorm,
  aiEvaluate,
  aiGenerateHack,
  aiParseVoiceDraft,
} from "./aiProvider";
import {
  getAppState,
  importSignedPatent,
  moderateLifehack,
  resetAppState,
  submitLifehack,
  tradeShares,
  upgradeLifehack,
  updateMetadata,
} from "./localEngine";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** Handles all /api/* locally — no backend required */
export async function handleLocalApiRequest(
  url: string,
  init?: RequestInit,
): Promise<Response> {
  const method = (init?.method || "GET").toUpperCase();
  const path = new URL(url, window.location.origin).pathname;
  let body: Record<string, unknown> = {};
  if (init?.body && typeof init.body === "string") {
    try {
      body = JSON.parse(init.body);
    } catch {
      return jsonResponse({ error: "Invalid JSON" }, 400);
    }
  }

  try {
    if (path === "/api/state" && method === "GET") {
      return jsonResponse(await getAppState());
    }
    if (path === "/api/state/reset" && method === "POST") {
      return jsonResponse(await resetAppState());
    }
    if (path === "/api/trade" && method === "POST") {
      const { hackId, type, amount } = body as {
        hackId: string;
        type: "BUY" | "SELL";
        amount: number;
      };
      return jsonResponse(await tradeShares(hackId, type, amount));
    }
    if (path === "/api/hack" && method === "POST") {
      return jsonResponse(
        await submitLifehack(body as Parameters<typeof submitLifehack>[0]),
      );
    }
    if (path === "/api/patent/import" && method === "POST") {
      return jsonResponse(
        await importSignedPatent(
          body as Parameters<typeof importSignedPatent>[0],
        ),
      );
    }
    if (path === "/api/upgrade" && method === "POST") {
      return jsonResponse(
        await upgradeLifehack(body as Parameters<typeof upgradeLifehack>[0]),
      );
    }
    if (path === "/api/moderate" && method === "POST") {
      const { hackId, action } = body as {
        hackId: string;
        action: "approve" | "reject";
      };
      return jsonResponse(await moderateLifehack(hackId, action));
    }
    if (path === "/api/state/update-metadata" && method === "POST") {
      return jsonResponse(
        await updateMetadata(body as Parameters<typeof updateMetadata>[0]),
      );
    }
    if (path === "/api/health" && method === "GET") {
      return jsonResponse({
        status: "ok",
        mode: "autonomous",
        storage: "indexeddb",
      });
    }
    if (path === "/api/gemini/evaluate" && method === "POST") {
      const { title, description, category } = body as {
        title: string;
        description: string;
        category: string;
      };
      return jsonResponse(
        await aiEvaluate(title, description, category || "Разное"),
      );
    }
    if (path === "/api/gemini/brainstorm" && method === "POST") {
      const { title, description, userPrompt, chosenAgents } = body as {
        title: string;
        description: string;
        userPrompt: string;
        chosenAgents?: string[];
      };
      return jsonResponse(
        await aiBrainstorm(title, description, userPrompt, chosenAgents),
      );
    }
    if (path === "/api/gemini/generate-hack" && method === "POST") {
      const { keyword } = body as { keyword?: string };
      return jsonResponse(await aiGenerateHack(keyword));
    }
    if (path === "/api/gemini/parse-voice-draft" && method === "POST") {
      const { transcript, lang } = body as { transcript: string; lang: string };
      return jsonResponse(await aiParseVoiceDraft(transcript, lang || "RU"));
    }

    return jsonResponse({ error: "Not found" }, 404);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return jsonResponse({ error: message }, 400);
  }
}
