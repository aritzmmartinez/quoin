import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const READ = /^\s*(select|pragma)\b/i;

export const TRANSACTION_MAX_WAIT_MS = 10_000;

const statement = (sql: string) => ({ sql, args: [], argTypes: [] });
const TAKE_WRITE_LOCK = statement(
  `UPDATE "Instrument" SET "id" = "id" WHERE 0`,
);
const ROLLBACK = statement("ROLLBACK");

function refuseWrite(sql: string): void {
  if (READ.test(sql)) return;
  throw new Error(
    `A write outside a transaction was refused: "${sql.slice(0, 60)}". Use prisma.$transaction(fn).`,
  );
}

class ReadGate {
  private open: Promise<void> | null = null;

  close(): () => void {
    let release = () => {};
    const open = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.open = open;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      if (this.open === open) this.open = null;
      release();
    };
  }

  async pass(): Promise<void> {
    while (this.open) await this.open;
  }
}

export class GuardedBetterSqlite3 extends PrismaBetterSqlite3 {
  override async connect(): ReturnType<PrismaBetterSqlite3["connect"]> {
    const connection = await super.connect();
    const { queryRaw, executeRaw, startTransaction } = connection;
    const gate = new ReadGate();
    connection.startTransaction = async (isolationLevel) => {
      const tx = await startTransaction.call(connection, isolationLevel);
      const reopen = gate.close();
      const { commit, rollback } = tx;
      tx.commit = async () => {
        try {
          return await commit.call(tx);
        } finally {
          reopen();
        }
      };
      tx.rollback = async () => {
        try {
          return await rollback.call(tx);
        } finally {
          reopen();
        }
      };
      try {
        await tx.executeRaw(TAKE_WRITE_LOCK);
      } catch (error) {
        await tx.executeRaw(ROLLBACK);
        await tx.rollback();
        throw error;
      }
      return tx;
    };
    connection.queryRaw = async (query) => {
      refuseWrite(query.sql);
      await gate.pass();
      return queryRaw.call(connection, query);
    };
    connection.executeRaw = async (query) => {
      refuseWrite(query.sql);
      await gate.pass();
      return executeRaw.call(connection, query);
    };
    return connection;
  }
}
