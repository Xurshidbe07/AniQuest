/**
 * PostgreSQL zaxira nusxasi (pg_dump + gzip).
 *
 * Ishlatish:
 *   npm run db:backup                 # backups/anime_quiz-YYYYMMDD-HHmmss.sql.gz
 *   npm run db:backup -- --keep 30    # oxirgi 30 tasini saqlash
 *
 * Talab: `pg_dump` mavjud bo‘lishi kerak (PATH yoki PG_DUMP_PATH yoki standart Windows yo‘li).
 * Production (Neon) uchun `.github/workflows/backup.yml` ga qarang.
 */
import "dotenv/config";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";

function argValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  if (index >= 0 && process.argv[index + 1]) return process.argv[index + 1];
  const eq = process.argv.find((arg) => arg.startsWith(`${name}=`));
  return eq ? eq.slice(name.length + 1) : undefined;
}

function findPgDump(): string {
  if (process.env.PG_DUMP_PATH && existsSync(process.env.PG_DUMP_PATH)) return process.env.PG_DUMP_PATH;
  if (process.platform === "win32") {
    for (const version of ["18", "17", "16", "15"]) {
      const candidate = `C:\\Program Files\\PostgreSQL\\${version}\\bin\\pg_dump.exe`;
      if (existsSync(candidate)) return candidate;
    }
  }
  return "pg_dump";
}

function tashkentStamp(date: Date = new Date()): string {
  const shifted = new Date(date.getTime() + 5 * 60 * 60 * 1000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return (
    `${shifted.getUTCFullYear()}${pad(shifted.getUTCMonth() + 1)}${pad(shifted.getUTCDate())}` +
    `-${pad(shifted.getUTCHours())}${pad(shifted.getUTCMinutes())}${pad(shifted.getUTCSeconds())}`
  );
}

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("[backup] DATABASE_URL o‘rnatilmagan.");
    process.exit(1);
  }

  const keep = Math.max(1, Number.parseInt(argValue("--keep") ?? process.env.BACKUP_KEEP ?? "14", 10) || 14);
  const outDir = resolve(argValue("--out") ?? process.env.BACKUP_DIR ?? "backups");
  mkdirSync(outDir, { recursive: true });

  const pgDump = findPgDump();
  const parsed = new URL(databaseUrl);
  const env: NodeJS.ProcessEnv = { ...process.env };
  if (parsed.password) env.PGPASSWORD = decodeURIComponent(parsed.password);
  // Neon/Supabase kabi provayderlar uchun SSL talab qilinishi mumkin — URL dagi parametrlar pg_dump ga o‘tadi.
  const connectionString = databaseUrl.replace(/([?&])schema=[^&]*&?/, "$1").replace(/[?&]$/, "");

  console.log(`[backup] pg_dump: ${pgDump}`);
  console.log(`[backup] manba: ${parsed.hostname}:${parsed.port || "5432"}${parsed.pathname}`);

  const started = Date.now();
  const chunks: Buffer[] = [];
  const errors: Buffer[] = [];

  await new Promise<void>((resolvePromise, reject) => {
    const child = spawn(
      pgDump,
      ["--no-owner", "--no-privileges", "--format=plain", `--dbname=${connectionString}`],
      { env, stdio: ["ignore", "pipe", "pipe"] },
    );
    child.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => errors.push(chunk));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(`pg_dump ${code} bilan tugadi: ${Buffer.concat(errors).toString("utf8").trim()}`));
    });
  });

  const sql = Buffer.concat(chunks);
  if (sql.length === 0) throw new Error("pg_dump bo‘sh natija qaytardi.");

  const gz = gzipSync(sql, { level: 9 });
  const fileName = `anime_quiz-${tashkentStamp()}.sql.gz`;
  const filePath = join(outDir, fileName);
  writeFileSync(filePath, gz);

  // Eski nusxalarni tozalash (faqat shu skript yaratgan fayllar).
  const backups = readdirSync(outDir)
    .filter((name) => /^anime_quiz-\d{8}-\d{6}\.sql\.gz$/.test(name))
    .map((name) => ({ name, mtime: statSync(join(outDir, name)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  for (const old of backups.slice(keep)) {
    unlinkSync(join(outDir, old.name));
    console.log(`[backup] eski nusxa o‘chirildi: ${old.name}`);
  }

  console.log(
    `[backup] tayyor: ${filePath} (${(gz.length / 1024 / 1024).toFixed(2)} MB gzip, ${((Date.now() - started) / 1000).toFixed(1)} s)`,
  );
}

main().catch((error) => {
  console.error("[backup] xatolik:", error instanceof Error ? error.message : error);
  process.exit(1);
});
