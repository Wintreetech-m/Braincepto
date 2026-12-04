import { describe, expect, it } from "vitest";
import { resolveDatabaseEnv } from "../../scripts/backend-env.mjs";

const localUri = "mongodb://127.0.0.1:27018/percepto?replicaSet=percepto";
const backendUri = "mongodb+srv://cluster.example.test/percepto";
const backend = { MONGO_URI: backendUri };
const root = { DATABASE_URL: localUri, PERCEPTO_MANAGED_MONGO: "1" };

describe("database selection at startup", () => {
  it("starts the root managed database when a cloud connection is saved in backend/.env", () => {
    expect(resolveDatabaseEnv(root, backend, {})).toEqual({
      uri: localUri,
      source: ".env",
      managedMongo: true,
    });
  });

  it("uses the saved backend connection in external mode", () => {
    expect(
      resolveDatabaseEnv(root, { ...backend, PERCEPTO_MANAGED_MONGO: "0" }, {}),
    ).toEqual({ uri: backendUri, source: "backend/.env", managedMongo: false });
  });

  it("uses an exported connection as an external database unless explicitly managed", () => {
    expect(
      resolveDatabaseEnv(root, backend, { DATABASE_URL: backendUri }),
    ).toEqual({
      uri: backendUri,
      source: "environment",
      managedMongo: false,
    });
  });

  it("allows an explicitly managed connection to be exported", () => {
    expect(resolveDatabaseEnv({}, backend, root)).toEqual({
      uri: localUri,
      source: "environment",
      managedMongo: true,
    });
  });
});
