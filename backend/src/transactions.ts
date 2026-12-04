import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { Prisma } from "@prisma/client";
import { db } from "./core";

function isPrismaError(error: unknown, code: string) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}

export async function transaction<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.$transaction(work);
    } catch (error) {
      if (!isPrismaError(error, "P2034") || attempt === 7) throw error;
      await delay(15 * (attempt + 1) + Math.random() * 25);
    }
  }
}

export async function guardedTransaction<T>(
  key: string,
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  if (!(await db.transactionGuard.findUnique({ where: { id: key } }))) {
    try {
      await db.transactionGuard.create({ data: { id: key } });
    } catch (error) {
      if (!isPrismaError(error, "P2002")) throw error;
    }
  }

  return transaction(async (tx) => {
    // Writing the same document forces overlapping transactions to conflict.
    await tx.transactionGuard.update({
      where: { id: key },
      data: { writeToken: randomUUID() },
    });
    return work(tx);
  });
}
