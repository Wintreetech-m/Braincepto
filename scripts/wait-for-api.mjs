import { setTimeout as delay } from "node:timers/promises";

const port = process.env.PORT ?? 3000;
const ready = `http://127.0.0.1:${port}/api/ready`;
const deadline = performance.now() + 30000;
let apiReady = false;

console.log("Waiting for the Braincepto API and MongoDB.");
while (performance.now() < deadline) {
  const response = await fetch(ready, {
    signal: AbortSignal.timeout(1000),
  }).catch(() => null);
  await response?.body?.cancel().catch(() => {});
  if (response?.ok) {
    apiReady = true;
    break;
  }
  await delay(500);
}

if (!apiReady) {
  console.error(
    "The Braincepto API did not become ready. Check the API output for MongoDB or port errors.",
  );
  process.exitCode = 1;
}
