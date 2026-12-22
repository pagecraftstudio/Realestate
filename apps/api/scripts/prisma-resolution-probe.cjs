/* Temporary CI diagnostic: inspect Prisma Client resolution after prisma generate. */
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const apiRoot = process.cwd();
const entry = path.join(apiRoot, "src/lib/prisma.ts");
const report = (label, value) => console.log(`[prisma-resolution] ${label}: ${value}`);
const exists = (p) => fs.existsSync(p);
const read = (p) => exists(p) ? fs.readFileSync(p, "utf8") : null;
const list = (p) => exists(p) && fs.statSync(p).isDirectory() ? fs.readdirSync(p).slice(0, 40).join(",") : "MISSING";

try {
  const resolved = require.resolve("@prisma/client", { paths: [apiRoot] });
  const realResolved = fs.realpathSync(resolved);
  const packageRoot = path.dirname(resolved);
  const packageJsonPath = path.join(packageRoot, "package.json");
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
  const candidates = [
    path.join(packageRoot, ".prisma/client"),
    path.resolve(packageRoot, "../.prisma/client"),
    path.resolve(packageRoot, "../../.prisma/client"),
    path.resolve(apiRoot, "node_modules/.prisma/client"),
    path.resolve(apiRoot, "../../node_modules/.prisma/client"),
  ];

  report("node.require.resolve", resolved);
  report("node.realpath", realResolved);
  report("package.version", packageJson.version);
  report("package.types", JSON.stringify(packageJson.types || null));
  report("package.typings", JSON.stringify(packageJson.typings || null));
  report("package.exports", JSON.stringify(packageJson.exports || null));
  report("package.root", packageRoot);
  report("package.default.d.ts", JSON.stringify(read(path.join(packageRoot, "default.d.ts"))));
  report("package.index.d.ts", JSON.stringify(read(path.join(packageRoot, "index.d.ts"))));

  for (let i = 0; i < candidates.length; i++) {
    const dir = candidates[i];
    report(`generated.candidate.${i}`, dir);
    report(`generated.candidate.${i}.exists`, exists(dir));
    report(`generated.candidate.${i}.files`, list(dir));
    for (const name of ["index.d.ts", "default.d.ts"]) {
      const file = path.join(dir, name);
      if (exists(file)) {
        const source = read(file);
        report(`generated.candidate.${i}.${name}.bytes`, Buffer.byteLength(source));
        report(`generated.candidate.${i}.${name}.head`, JSON.stringify(source.slice(0, 700)));
      }
    }
  }

  const client = require("@prisma/client");
  for (const name of ["PrismaClient", "Prisma", "UserRole", "ViewingStatus", "CommunicationChannel", "PropertyType", "PurchasePurpose", "FinancingPreference"]) {
    report(`runtime.export.${name}`, Object.prototype.hasOwnProperty.call(client, name));
  }

  const configPath = path.join(apiRoot, "tsconfig.json");
  const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
  if (configFile.error) throw new Error(ts.flattenDiagnosticMessageText(configFile.error.messageText, "\\n"));
  const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, apiRoot);
  const resolution = ts.resolveModuleName("@prisma/client", entry, parsed.options, ts.sys);
  const packageTypes = path.join(packageRoot, "default.d.ts");
  const generatedTypes = ts.resolveModuleName(".prisma/client/default", packageTypes, parsed.options, ts.sys);
  report("typescript.entry", entry);
  report("typescript.resolved", resolution.resolvedModule?.resolvedFileName ?? "NOT_RESOLVED");
  report("typescript.extension", resolution.resolvedModule?.extension ?? "n/a");
  report("typescript.prisma-generated-types.from", packageTypes);
  report("typescript.prisma-generated-types.resolved", generatedTypes.resolvedModule?.resolvedFileName ?? "NOT_RESOLVED");
  report("typescript.prisma-generated-types.extension", generatedTypes.resolvedModule?.extension ?? "n/a");
} catch (error) {
  console.error("[prisma-resolution] probe failed:", error && error.stack ? error.stack : error);
  process.exitCode = 1;
}
