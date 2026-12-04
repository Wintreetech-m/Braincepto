import { spawn } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { loadBackendEnv } from "./backend-env.mjs";

try {
  const { source } = loadBackendEnv();
  const requireBackend = createRequire(
    new URL("../backend/package.json", import.meta.url),
  );
  const task = process.argv[2];

  if (task === "check") {
    if (!source)
      throw new Error(
        "Save a MongoDB connection URI in backend/.env or set DATABASE_URL.",
      );
    const { PrismaClient } = requireBackend("@prisma/client");
    const db = new PrismaClient();
    try {
      await db.$runCommandRaw({ ping: 1 });
      console.log(`MongoDB connection verified (settings from ${source}).`);
    } catch (error) {
      const code = error?.errorCode ?? error?.code;
      const suffix = /^P\d{4}$/.test(code ?? "") ? ` (${code})` : "";
      throw new Error(
        `MongoDB connection failed${suffix}. Check the saved URI, database login, and network access.`,
      );
    } finally {
      await db.$disconnect();
    }
  } else {
    const prisma = () =>
      join(
        dirname(requireBackend.resolve("prisma/package.json")),
        "build/index.js",
      );
    const commands = {
      generate: () => [prisma(), "generate"],
      push: () => [prisma(), "db", "push", "--skip-generate"],
    };
    if (!Object.hasOwn(commands, task))
      throw new Error("Unknown backend task.");
    const child = spawn(
      process.execPath,
      [...commands[task](), ...process.argv.slice(3)],
      { stdio: "inherit" },
    );
    const [code] = await once(child, "exit");
    process.exitCode = code ?? 1;
  }
} catch (error) {
  console.error(
    error instanceof Error ? error.message : "Backend task failed.",
  );
  process.exitCode = 1;
}
