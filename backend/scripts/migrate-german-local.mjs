import "reflect-metadata";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { DataSource } from "typeorm";
import { loadEnvironment } from "../dist/config/environment.js";
import { databaseOptions } from "../dist/database/options.js";

const migration = "GermanEditorialLabels1797069600000";
if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error("Run this command in an interactive local terminal.");
  process.exit(1);
}

let source;
let prompt;
try {
  const env = loadEnvironment();
  if (env.nodeEnv !== "development" || env.dbHost !== "127.0.0.1" || env.dbPort !== 3306 ||
      env.dbDatabase !== "voic_development" || env.dbUsername !== "voic_app") throw new Error();
  let muted = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!muted) process.stdout.write(chunk, encoding);
      done();
    },
  });
  prompt = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
  const username = (await prompt.question("MySQL migration username [root]: ")).trim() || "root";
  process.stdout.write("MySQL migration password (hidden): ");
  muted = true;
  const password = await prompt.question("");
  prompt.close();
  process.stdout.write("\n");

  source = new DataSource({ ...databaseOptions(env), username, password });
  await source.initialize();
  const applied = new Set((await source.query("SELECT name FROM voic_migrations")).map((row) => row.name));
  const pending = source.migrations.map((m) => m.name).filter((name) => name && !applied.has(name));
  if (pending.length === 0 && applied.has(migration)) {
    console.log("The German migration is already applied.");
  } else {
    if (pending.length !== 1 || pending[0] !== migration) throw new Error();
    await source.runMigrations();
    console.log("The additive German migration is applied to voic_development.");
  }
} catch {
  console.error("Migration refused or failed. Verify the VOIC development target, existing migrations and local migration credentials.");
  process.exitCode = 1;
} finally {
  prompt?.close();
  if (source?.isInitialized) await source.destroy();
}
