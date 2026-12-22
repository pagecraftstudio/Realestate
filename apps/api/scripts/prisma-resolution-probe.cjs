/* Temporary CI diagnostic: inspect Prisma Client resolution after prisma generate. */
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const apiRoot = process.cwd();
const entry = path.join(apiRoot, "src/lib/prisma.ts");
const report = (label, value) => console.log(`[prisma-resolution] ${label}: ${value}`);
const exists = (p) => fs.existsSync(p);

try {
  const resolved = require.resolve("@prisma/client", { paths: [apiRoot] });
  const realResolved = fs.realpathSync(resolved);
  const packageRoot = path.dirname(resolved);
  const generatedRoot = path.join(packageRoot, ".prisma/client");
  report("node.require.resolve", resolved);
  report("node.realpath", realResolved);
  report("package.version", require("@prisma/client/package.json").version);
  report("generated.client.dir", generatedRoot);
  report("generated.index.d.ts.exists", exists(path.join(generatedRoot, "index.d.ts")));
  report("generated.default.d.ts.exists", exists(path.join(generatedRoot, "default.d.ts")));

  const client = require("@prisma/client");
  for (const name of ["PrismaClient", "Prisma", "UserRole", "ViewingStatus", "CommunicationChannel", "PropertyType", "PurchasePurpose", "FinancingPreference"]) {
    report(`runtime.export.${name}`, Object.prototype.hasOwnProperty.call(client, name));
  }

  const configPath = path.join(apiRoot, "tsconfig.json");
  const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
  if (configFile.error) throw new Error(ts.flattenDiagnosticMessageText(configFile.error.messageText, "\n"));
  const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, apiRoot);
  const resolution = ts.resolveModuleName("@prisma/client", entry, parsed.options, ts.sys);
  report("typescript.entry", entry);
  report("typescript.resolved", resolution.resolvedModule?.resolvedFileName ?? "NOT_RESOLVED");
  report("typescript.extension", resolution.resolvedModule?.extension ?? "n/a");

  const declarations = [
    path.join(generatedRoot, "index.d.ts"),
    path.join(generatedRoot, "default.d.ts"),
    path.join(packageRoot, "index.d.ts"),
  ];
  for (const file of declarations) {
    if (!exists(file)) continue;
    const source = fs.readFileSync(file, "utf8");
    report(`declaration.${path.relative(apiRoot, file)}.bytes`, Buffer.byteLength(source));
    for (const name of ["UserRole", "ViewingStatus", "CommunicationChannel", "PropertyType", "PurchasePurpose", "FinancingPreference", "Prisma"]) {
      report(`declaration.${path.relative(apiRoot, file)}.contains.${name}`, new RegExp(`\\b${name}\\b`).test(source));
    }
  }
} catch (error) {
  console.error("[prisma-resolution] probe failed:", error && error.stack ? error.stack : error);
  process.exitCode = 1;
}
