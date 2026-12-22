import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { createFileRoute } from "@tanstack/react-router";

import { KES_MODEL, allowedChatOrigin, chatRequestSchema, type ChatStreamEvent } from "@/lib/kes";
import { buildKesInstructions } from "@/lib/kes.server";

function friendlyError(error: unknown): { status: number; message: string } {
  if (error instanceof GatewayError) {
    console.error("Kes gateway error", error.code, error.httpStatus, error.message);
    if (error.httpStatus === 429) {
      return {
        status: 429,
        message: "Kes is handling a lot of questions right now. Please try again in a moment.",
      };
    }
    if (error.httpStatus === 402) {
      return {
        status: 402,
        message: "Kes is unavailable right now. Please use Talk to a human instead.",
      };
    }
  } else {
    console.error("Kes error", error);
  }
  return { status: 502, message: "Kes couldn't reply just now. Please try again." };
}

/** Lets a static copy of the app on another origin read the reply. */
function corsHeaders(request: Request): Record<string, string> {
  const origin = allowedChatOrigin(
    request.headers.get("origin"),
    process.env["KES_ALLOWED_ORIGINS"],
  );
  return origin ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : { Vary: "Origin" };
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      OPTIONS: ({ request }) =>
        new Response(null, {
          status: 204,
          headers: {
            ...corsHeaders(request),
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type",
            "Access-Control-Max-Age": "86400",
          },
        }),
      POST: async ({ request }) => {
        const cors = corsHeaders(request);
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid request." }, { status: 400, headers: cors });
        }
        const parsed = chatRequestSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json({ error: "Invalid request." }, { status: 400, headers: cors });
        }

        let stream: Awaited<ReturnType<typeof streamKes>>;
        try {
          stream = await streamKes(parsed.data);
        } catch (error) {
          const { status, message } = friendlyError(error);
          return Response.json({ error: message }, { status, headers: cors });
        }

        const encoder = new TextEncoder();
        const send = (
          controller: ReadableStreamDefaultController<Uint8Array>,
          event: ChatStreamEvent,
        ) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));

        const out = new ReadableStream<Uint8Array>({
          async start(controller) {
            try {
              for await (const event of stream) {
                if (event.type === "response.output_text.delta") {
                  send(controller, { type: "delta", text: event.delta });
                }
              }
              send(controller, { type: "done" });
            } catch (error) {
              // Headers are already sent, so the failure travels inside the stream.
              send(controller, { type: "error", message: friendlyError(error).message });
            } finally {
              controller.close();
            }
          },
        });

        return new Response(out, {
          headers: {
            ...cors,
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});

function streamKes(data: ReturnType<typeof chatRequestSchema.parse>) {
  return streamResponse({
    model: KES_MODEL,
    instructions: buildKesInstructions(data),
    input: data.messages.map((message) => ({ role: message.role, content: message.content })),
  });
}
