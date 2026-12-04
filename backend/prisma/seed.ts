import { hash, verify, Algorithm } from "@node-rs/argon2";
import { z } from "zod";
import { db, policyVersion } from "../src/core";

const emailAddress = z.email().transform((email) => email.toLowerCase());

async function provision({
  email,
  name,
  password,
  role,
}: {
  email: string;
  name: string;
  password: string;
  role: "ADMIN" | "CUSTOMER";
}) {
  await db.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({ where: { email } });
    const verified = role === "ADMIN";
    if (!existing) {
      await tx.user.create({
        data: {
          email,
          name,
          adult: true,
          verified,
          policyVersion,
          role,
          password: await hash(password, { algorithm: Algorithm.Argon2id }),
        },
      });
      return;
    }
    if (existing.role !== role)
      throw new Error(
        "The account email is already assigned to a different role.",
      );

    const passwordChanged = !(await verify(existing.password, password));
    await tx.user.update({
      where: { id: existing.id },
      data: {
        ...(verified ? { name, verified: true } : {}),
        ...(passwordChanged
          ? {
              password: await hash(password, { algorithm: Algorithm.Argon2id }),
            }
          : {}),
      },
    });
    if (passwordChanged) {
      await tx.loginSession.deleteMany({ where: { userId: existing.id } });
      await tx.token.deleteMany({
        where: { userId: existing.id, purpose: "reset-password" },
      });
    }
  });
}

try {
  const adminEmail = emailAddress.safeParse(process.env.ADMIN_EMAIL?.trim());
  const adminPassword = process.env.ADMIN_PASSWORD;
  const testEmail = process.env.TEST_ACCOUNT_EMAIL?.trim();
  const testPassword = process.env.TEST_ACCOUNT_PASSWORD;

  if (
    !adminEmail.success ||
    !adminPassword ||
    adminPassword.length < 12 ||
    adminPassword.length > 128
  )
    throw new Error(
      "Set ADMIN_EMAIL and ADMIN_PASSWORD (12–128 characters) before provisioning.",
    );

  const test = emailAddress.safeParse(testEmail);
  if (
    (testEmail || testPassword) &&
    (!test.success ||
      !testPassword ||
      testPassword.length < 10 ||
      testPassword.length > 128 ||
      test.data === adminEmail.data)
  )
    throw new Error(
      "Set a distinct TEST_ACCOUNT_EMAIL and TEST_ACCOUNT_PASSWORD (10–128 characters).",
    );

  await provision({
    email: adminEmail.data,
    name: process.env.ADMIN_USERNAME?.trim() || "admin",
    password: adminPassword,
    role: "ADMIN",
  });
  process.stdout.write("Administrator account is provisioned.\n");

  if (test.success && testPassword) {
    await provision({
      email: test.data,
      name: "Test Player",
      password: testPassword,
      role: "CUSTOMER",
    });
    process.stdout.write("Test customer account is provisioned.\n");
  }
} finally {
  await db.$disconnect();
}
