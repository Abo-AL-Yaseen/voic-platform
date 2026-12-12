import "reflect-metadata";
import { DataSource } from "typeorm";
import { loadEnvironment } from "../dist/config/environment.js";
import { databaseOptions } from "../dist/database/options.js";
import { importGermanContent } from "../dist/content/german-import.js";

let source;
try {
  const env = loadEnvironment();
  const apply = process.argv.includes("--apply");
  const development = env.nodeEnv === "development" && env.dbDatabase === "voic_development" &&
    env.dbUsername === "voic_app";
  const disposable = env.nodeEnv === "test" && /^voic_test_[a-f0-9]{16}$/.test(env.dbDatabase) &&
    env.dbDatabase === env.dbUsername;
  if (!(development || disposable) || env.dbHost !== "127.0.0.1" ||
      (apply && process.env.CONFIRM_GERMAN_CONTENT !== "yes")) throw new Error("target");
  source = new DataSource(databaseOptions(env));
  await source.initialize();
  const result = await importGermanContent(source, apply);
  console.log(JSON.stringify(result, null, 2));
  if (result.conflicts.length) process.exitCode = 2;
} catch {
  console.error("German content import refused or failed. Check the local target, migrations and confirmation.");
  process.exitCode = 1;
} finally {
  if (source?.isInitialized) await source.destroy();
}
