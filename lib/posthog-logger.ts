import { SeverityNumber, type AnyValueMap, type Logger } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { after } from "next/server";

// Dedicated logger for PostHog Logs. It is NOT attached to the global OpenTelemetry API or to console, so only lines
// emitted through logServerEvent() leave the app. To also export other loggers, register this provider with
// `logs.setGlobalLoggerProvider(getLoggerProvider())` from "@opentelemetry/api-logs" in instrumentation.ts register().
let provider: LoggerProvider | null = null;
let logger: Logger | null = null;
let warned = false;

function getLogger(): Logger | null {
  if (logger) return logger;
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim().replace(/\/+$/, "");
  if (!token || !host) {
    if (!warned && process.env.NODE_ENV !== "production") {
      warned = true;
      const missing = !token ? "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN" : "NEXT_PUBLIC_POSTHOG_HOST";
      console.warn(
        `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`,
      );
    }
    return null;
  }
  provider = new LoggerProvider({
    resource: resourceFromAttributes({ "service.name": "through-vacations-web" }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host}/i/v1/logs`,
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        }),
      }),
    ],
  });
  logger = provider.getLogger("through-vacations-web");
  return logger;
}

type Level = "info" | "warn" | "error";
const severity: Record<Level, SeverityNumber> = {
  info: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
  error: SeverityNumber.ERROR,
};

/**
 * Emits one structured log line to PostHog Logs. Attributes must be non-sensitive (no names, emails, phones,
 * request bodies or secrets). Never throws and never waits on delivery: the flush runs after the response is sent.
 */
export function logServerEvent(level: Level, body: string, attributes: AnyValueMap = {}): void {
  try {
    const target = getLogger();
    if (!target || !provider) return;
    target.emit({ body, severityNumber: severity[level], severityText: level.toUpperCase(), attributes });
    const flushing = provider;
    after(() => flushing.forceFlush().catch(() => {}));
  } catch {
    // Logging must never fail the request.
  }
}
