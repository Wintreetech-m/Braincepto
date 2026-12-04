import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const connectionKeys = ["DATABASE_URL", "MONGO_URL", "MONGO_URI"];

function readEnv(path) {
  const file = new URL(path, import.meta.url);
  return existsSync(file) ? parseEnv(readFileSync(file, "utf8")) : {};
}

function databaseUri(values) {
  return connectionKeys
    .map((key) =>
      Object.entries(values)
        .find(([name]) => name.toUpperCase() === key)?.[1]
        ?.trim(),
    )
    .find(Boolean);
}

export function resolveDatabaseEnv(root, backend, environment) {
  const flag = "PERCEPTO_MANAGED_MONGO";
  const inheritedUri = databaseUri(environment);
  const backendUri = databaseUri(backend);
  const managed =
    (environment[flag] ??
      (inheritedUri ? undefined : (backend[flag] ?? root[flag]))) === "1";
  if (inheritedUri)
    return { uri: inheritedUri, source: "environment", managedMongo: managed };

  // An explicit managed mode in the root selects its local connection even
  // when backend/.env keeps a separate cloud connection for external mode.
  if (backendUri && (!managed || backend[flag] === "1"))
    return { uri: backendUri, source: "backend/.env", managedMongo: managed };

  const uri = databaseUri(root);
  return { uri, source: uri ? ".env" : null, managedMongo: managed };
}

export function loadBackendEnv() {
  const backend = readEnv("../backend/.env");
  const root = readEnv("../.env");
  const { uri, source, managedMongo } = resolveDatabaseEnv(
    root,
    backend,
    process.env,
  );

  for (const [key, value] of Object.entries({ ...root, ...backend })) {
    if (!connectionKeys.includes(key.toUpperCase())) process.env[key] ??= value;
  }
  process.env.PERCEPTO_MANAGED_MONGO = managedMongo ? "1" : "0";
  if (uri) {
    const parts =
      /^(mongodb(?:\+srv)?:\/\/[^/?#]+)(\/[^?#]*)?(\?[^#]*)?$/i.exec(uri);
    if (!parts)
      throw new Error(
        "Set DATABASE_URL, MONGO_URL or MONGO_URI to a valid MongoDB connection URI.",
      );
    const [, hosts, path, query = ""] = parts;
    process.env.DATABASE_URL =
      path && path !== "/" ? uri : hosts + "/percepto" + query;
  }
  return { managedMongo, source };
}
