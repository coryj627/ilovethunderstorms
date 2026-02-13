#!/usr/bin/env node

import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

function loadDotEnv(pathname = ".env") {
  const fullPath = resolve(process.cwd(), pathname);
  if (!existsSync(fullPath)) {
    return;
  }

  const content = readFileSync(fullPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const match = line.match(/^([\w.-]+)\s*=\s*(.*)$/);
    if (!match) {
      continue;
    }

    const key = match[1];
    let value = match[2] ?? "";

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function getArgFlag(flag) {
  return process.argv.slice(2).includes(flag);
}

function getEventNameArg() {
  const arg = process.argv.slice(2).find((value) => !value.startsWith("--"));
  return arg || "codex_traffic_test";
}

async function postEvent({ url, payload }) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  return response;
}

loadDotEnv();

const measurementId = process.env.measurement_id || process.env.GA_MEASUREMENT_ID;
const apiSecret = process.env.api_secret || process.env.GA_API_SECRET;
const eventName = getEventNameArg();
const skipDebug = getArgFlag("--skip-debug");
const dryRun = getArgFlag("--dry-run");

if (!measurementId || !apiSecret) {
  console.error("Missing GA credentials.");
  console.error("Required: measurement_id and api_secret in .env (or GA_MEASUREMENT_ID / GA_API_SECRET).");
  process.exit(1);
}

const clientId = `${Date.now()}.${Math.floor(Math.random() * 1_000_000_000)}`;
const sessionId = Date.now();

const payload = {
  client_id: clientId,
  events: [
    {
      name: eventName,
      params: {
        engagement_time_msec: 100,
        session_id: sessionId,
        source: "traffic-test-cli"
      }
    }
  ]
};

const query = new URLSearchParams({
  measurement_id: measurementId,
  api_secret: apiSecret
});

const collectUrl = `https://www.google-analytics.com/mp/collect?${query.toString()}`;
const debugUrl = `https://www.google-analytics.com/debug/mp/collect?${query.toString()}`;

console.log(`GA traffic test starting for event "${eventName}"`);
console.log(`measurement_id: ${measurementId}`);
console.log(`client_id: ${clientId}`);

if (dryRun) {
  console.log("Dry run enabled, not sending any event.");
  process.exit(0);
}

if (!skipDebug) {
  const debugResponse = await postEvent({ url: debugUrl, payload });
  let debugBody = {};
  try {
    debugBody = await debugResponse.json();
  } catch {
    // Ignore parse failure; we still inspect status code.
  }

  const validationMessages = Array.isArray(debugBody?.validationMessages)
    ? debugBody.validationMessages
    : [];

  if (!debugResponse.ok) {
    console.error(`Debug validation failed with status ${debugResponse.status}.`);
    process.exit(1);
  }

  if (validationMessages.length > 0) {
    console.error("GA debug endpoint returned validation messages:");
    for (const message of validationMessages) {
      const code = message.validationCode || "UNKNOWN";
      const description = message.description || "No description";
      console.error(`- ${code}: ${description}`);
    }
    process.exit(1);
  }

  console.log("Debug validation passed.");
}

const collectResponse = await postEvent({ url: collectUrl, payload });

if (!collectResponse.ok) {
  const text = await collectResponse.text();
  console.error(`Collect request failed with status ${collectResponse.status}.`);
  if (text) {
    console.error(text);
  }
  process.exit(1);
}

console.log("Event sent to GA successfully.");
console.log("Tip: open GA4 Realtime reports to confirm the event appears.");
