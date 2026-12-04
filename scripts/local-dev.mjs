import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { createConnection } from "node:net";
import { resolve } from "node:path";
import concurrently from "concurrently";
import { loadBackendEnv } from "./backend-env.mjs";

const databaseOnly = process.argv.includes("--database-only");
const shutdown = new AbortController();
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => shutdown.abort());
}

function portIsOpen(port) {
  return new Promise((resolve) => {
    const socket = createConnection({ host: "127.0.0.1", port });
    socket.setTimeout(800);
    const finish = (open) => {
      socket.destroy();
      resolve(open);
    };
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

function prepareDatabase() {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [process.env.npm_execpath, "run", "db:push"],
      {
        stdio: "inherit",
      },
    );
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) resolve();
      else
        reject(
          new Error(
            "MongoDB schema setup failed. Check the connection and restart Braincepto.",
          ),
        );
    });
  });
}

let ownedMongo;
try {
  const { managedMongo: managed, source } = loadBackendEnv();
  if (!source)
    throw new Error(
      managed
        ? "Set a local DATABASE_URL in .env before starting managed MongoDB."
        : "Set MONGO_URL in backend/.env or DATABASE_URL in .env before starting Braincepto. See the local setup in README.md.",
    );
  if (databaseOnly && !managed)
    throw new Error(
      "Set PERCEPTO_MANAGED_MONGO=1 in .env to use npm run db:local.",
    );

  if (managed) {
    const uri = new URL(process.env.DATABASE_URL);
    const replicaSet = uri.searchParams.get("replicaSet");
    if (
      uri.protocol !== "mongodb:" ||
      uri.hostname !== "127.0.0.1" ||
      !uri.port ||
      !replicaSet ||
      uri.pathname.length < 2 ||
      uri.username ||
      uri.password
    ) {
      throw new Error(
        "Managed MongoDB requires a loopback DATABASE_URL with a port, database name, and replicaSet.",
      );
    }
    const port = Number(uri.port);
    if (!(await portIsOpen(port))) {
      const { MongoMemoryReplSet } = await import("mongodb-memory-server-core");
      const dbPath = resolve(
        process.env.PERCEPTO_MONGO_DATA_DIR ?? ".local-verification/dev-mongo",
      );
      await mkdir(dbPath, { recursive: true });
      console.log("Starting Braincepto's local MongoDB replica set.");
      ownedMongo = await MongoMemoryReplSet.create({
        binary: {
          version: "8.2.6",
          downloadDir: resolve(".local-verification/mongo-bin"),
        },
        replSet: {
          count: 1,
          name: replicaSet,
          ip: "127.0.0.1",
          storageEngine: "wiredTiger",
        },
        instanceOpts: [{ dbPath, port }],
      });
    }
    await prepareDatabase();
    console.log("Braincepto's local MongoDB is ready.");
  }

  if (databaseOnly) {
    if (ownedMongo && !shutdown.signal.aborted) {
      await new Promise((resolve) =>
        shutdown.signal.addEventListener("abort", resolve, { once: true }),
      );
    }
  } else if (!shutdown.signal.aborted) {
    const { result } = concurrently(
      [
        { name: "api", command: "npm run dev -w @percepto/api" },
        {
          name: "web",
          command: "node scripts/wait-for-api.mjs && npm run dev -w @percepto/web",
        },
      ],
      { killOthersOn: ["success", "failure"] },
    );
    try {
      await result;
    } catch (error) {
      if (!shutdown.signal.aborted) throw error;
    }
  }
} catch (error) {
  console.error(
    error instanceof Error
      ? error.message
      : "A Braincepto development process exited.",
  );
  process.exitCode = 1;
} finally {
  await ownedMongo?.stop({ doCleanup: false });
}
