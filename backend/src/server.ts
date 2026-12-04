import { createApp, origin } from "./app";
import { db } from "./core";
const port = Number(process.env.PORT ?? 3000);
const server = createApp().listen(port, process.env.HOST ?? "127.0.0.1", () => {
  process.stdout.write(
    JSON.stringify({ service: "percepto-api", port, origin }) + "\n",
  );
});
function shutdown() {
  server.close(() => {
    void db.$disconnect().finally(() => process.exit(0));
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
