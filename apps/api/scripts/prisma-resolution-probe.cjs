/* Temporary CI diagnostic: inspect Prisma Client resolution after prisma generate. */
const fs = require("node:fs");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const ts = require("typescript");
const tsPackagePath = require.resolve("typescript");
const tsPackage = require(path.resolve(path.dirname(tsPackagePath), "../package.json"));
const pathEntries = (process.env.PATH || "").split(path.delimiter);
const tscCandidates = pathEntries.map((dir) => path.join(dir, "tsc")).filter((file) => fs.existsSync(file));
console.log(`[prisma-resolution] diagnostic.typescript.version: ${ts.version}`);
console.log(`[prisma-resolution] diagnostic.typescript.package-version: ${tsPackage.version}`);
console.log(`[prisma-resolution] diagnostic.typescript.path: ${fs.realpathSync(tsPackagePath)}`);
console.log(`[prisma-resolution] diagnostic.tsc.path-first: ${tscCandidates[0] ? fs.realpathSync(tscCandidates[0]) : "NOT_FOUND"}`);
console.log(`[prisma-resolution] diagnostic.cwd: ${process.cwd()}`);
console.log(`[prisma-resolution] diagnostic.npm_execpath: ${process.env.npm_execpath || "NOT_SET"}`);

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
  const cronEntry = path.join(apiRoot, "api/cron/expire-reservations.ts");
  const cronResolution = ts.resolveModuleName("@prisma/client", cronEntry, parsed.options, ts.sys);
  report("typescript.cron-entry", cronEntry);
  report("typescript.cron-resolved", cronResolution.resolvedModule?.resolvedFileName ?? "NOT_RESOLVED");
  report("typescript.cron-extension", cronResolution.resolvedModule?.extension ?? "n/a");

  const generatedIndex = read(path.join(candidates[2], "index.d.ts")) || "";
  for (const name of ["PrismaClient", "Prisma", "UserRole", "ViewingStatus", "CommunicationChannel", "PropertyType", "PurchasePurpose", "FinancingPreference"]) {
    report(`generated.declaration.contains.${name}`, generatedIndex.includes(name));
  }

  // Inspect the same TypeScript Program used by the real project build.
  const program = ts.createProgram(parsed.fileNames, parsed.options);
  const checker = program.getTypeChecker();
  const semanticDiagnostics = ts.getPreEmitDiagnostics(program);
  const prismaExportDiagnostics = semanticDiagnostics.filter((diagnostic) =>
    diagnostic.code === 2305 && diagnostic.file && diagnostic.file.fileName.includes("/apps/api/")
  );
  report("project-program.semantic-diagnostics.total", semanticDiagnostics.length);
  report("project-program.semantic-diagnostics.prisma-export-errors", prismaExportDiagnostics.length);
  for (const diagnostic of prismaExportDiagnostics.slice(0, 30)) {
    const position = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start || 0);
    report(
      "project-program.semantic-diagnostic",
      `${path.relative(apiRoot, diagnostic.file.fileName)}:${position.line + 1} TS${diagnostic.code} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, " ")}`
    );
  }
  const prismaSource = program.getSourceFile(entry);


  const prismaImportGroups = new Map();
  for (const sourceFile of program.getSourceFiles()) {
    if (sourceFile.fileName.includes("/node_modules/")) continue;
    for (const statement of sourceFile.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier) || statement.moduleSpecifier.text !== "@prisma/client") continue;
      const moduleSymbol = checker.getSymbolAtLocation(statement.moduleSpecifier);
      const exports = moduleSymbol ? checker.getExportsOfModule(moduleSymbol).map((symbol) => symbol.getName()) : [];
      const resolvedFromFile = ts.resolveModuleName("@prisma/client", sourceFile.fileName, parsed.options, ts.sys).resolvedModule?.resolvedFileName ?? "NOT_RESOLVED";
      const key = `${resolvedFromFile} | exports=${exports.length} | PrismaClient=${exports.includes("PrismaClient")}`;
      prismaImportGroups.set(key, (prismaImportGroups.get(key) || 0) + 1);
    }
  }
  report("project-program.prisma-import-groups", JSON.stringify([...prismaImportGroups.entries()]));
  const cronSource = program.getSourceFile(cronEntry);
  if (cronSource) {
    for (const statement of cronSource.statements) {
      if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier) && statement.moduleSpecifier.text === "@prisma/client") {
        const moduleSymbol = checker.getSymbolAtLocation(statement.moduleSpecifier);
        const exportNames = moduleSymbol ? checker.getExportsOfModule(moduleSymbol).map((symbol) => symbol.getName()) : [];
        report("project-program.cron.module-symbol", Boolean(moduleSymbol));
        report("project-program.cron.module-exports.count", exportNames.length);
        report("project-program.cron.module-exports.PrismaClient", exportNames.includes("PrismaClient"));
        report("project-program.cron.module-exports.sample", exportNames.slice(0, 20).join(","));
      }
    }
  } else {
    report("project-program.cron-source", "NOT_IN_PROGRAM");
  }
  if (prismaSource) {
    for (const statement of prismaSource.statements) {
      if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier) && statement.moduleSpecifier.text === "@prisma/client") {
        const moduleSymbol = checker.getSymbolAtLocation(statement.moduleSpecifier);
        const exportNames = moduleSymbol ? checker.getExportsOfModule(moduleSymbol).map((symbol) => symbol.getName()) : [];
        report("project-program.module-symbol", Boolean(moduleSymbol));
        report("project-program.module-exports.count", exportNames.length);
        report("project-program.module-exports.required", ["PrismaClient", "Prisma", "UserRole", "ViewingStatus", "CommunicationChannel", "PropertyType", "PurchasePurpose", "FinancingPreference"].map((name) => `${name}=${exportNames.includes(name)}`).join(","));
        report("project-program.module-exports.sample", exportNames.slice(0, 30).join(","));
      }
    }
  }

  // Reproduce Vercel's legacy @vercel/node TypeScript language-service setup.
  // Its register() implementation clears tsconfig files/include when options.files is unset,
  // then checks only each serverless entry as it is transpiled.
  const vercelConfig = JSON.parse(JSON.stringify(configFile.config));
  vercelConfig.files = [];
  vercelConfig.include = [];
  vercelConfig.compilerOptions = Object.assign({}, vercelConfig.compilerOptions, {
    sourceMap: true,
    inlineSourceMap: false,
    inlineSources: true,
    declaration: false,
    noEmit: false,
    outDir: "$ts-node$",
  });
  const vercelParsed = ts.parseJsonConfigFileContent(vercelConfig, ts.sys, apiRoot, undefined, configPath);
  const vercelCache = new Map();
  const vercelHost = {
    getScriptFileNames: () => Array.from(vercelCache.keys()),
    getScriptVersion: (fileName) => vercelCache.has(fileName) ? "1" : "",
    getScriptSnapshot(fileName) {
      let contents = vercelCache.get(fileName);
      if (contents === undefined) {
        contents = ts.sys.readFile(fileName);
        if (contents === undefined) return;
        vercelCache.set(fileName, contents);
      }
      return ts.ScriptSnapshot.fromString(contents);
    },
    readFile: ts.sys.readFile,
    readDirectory: ts.sys.readDirectory,
    getDirectories: ts.sys.getDirectories,
    fileExists: ts.sys.fileExists,
    directoryExists: ts.sys.directoryExists,
    getNewLine: () => ts.sys.newLine,
    useCaseSensitiveFileNames: () => ts.sys.useCaseSensitiveFileNames,
    getCurrentDirectory: () => apiRoot,
    getCompilationSettings: () => vercelParsed.options,
    getDefaultLibFileName: () => ts.getDefaultLibFilePath(vercelParsed.options),
    getCustomTransformers: () => undefined,
  };
  const vercelService = ts.createLanguageService(vercelHost, ts.createDocumentRegistry(ts.sys.useCaseSensitiveFileNames, apiRoot));
  for (const relativeEntry of ["api/index.ts", "api/cron/expire-reservations.ts"]) {
    const absoluteEntry = path.join(apiRoot, relativeEntry);
    const sourceText = ts.sys.readFile(absoluteEntry);
    if (sourceText === undefined) {
      report(`vercel-language-service.${relativeEntry}.entry`, "MISSING");
      continue;
    }
    vercelCache.set(absoluteEntry, sourceText);
    const diagnostics = vercelService.getSemanticDiagnostics(absoluteEntry).concat(vercelService.getSyntacticDiagnostics(absoluteEntry));
    const prismaErrors = diagnostics.filter((diagnostic) => diagnostic.code === 2305 && diagnostic.file && diagnostic.file.fileName.includes("/apps/api/"));
    report(`vercel-language-service.${relativeEntry}.diagnostics`, diagnostics.length);
    report(`vercel-language-service.${relativeEntry}.prisma-export-errors`, prismaErrors.length);
    for (const diagnostic of prismaErrors.slice(0, 20)) {
      const position = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start || 0);
      report(`vercel-language-service.${relativeEntry}.error`, `${path.relative(apiRoot, diagnostic.file.fileName)}:${position.line + 1} TS${diagnostic.code} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, " ")}`);
    }
  }

  // Vercel invokes its language service separately for each source file in the function graph.
  // Replay that per-file sequence using the same initially-empty root-file cache.
  const perFilePrismaErrors = [];
  for (const fileName of parsed.fileNames) {
    if (!fileName.endsWith(".ts") || fileName.includes("/node_modules/")) continue;
    const sourceText = ts.sys.readFile(fileName);
    if (sourceText === undefined) continue;
    vercelCache.set(fileName, sourceText);
    const diagnostics = vercelService.getSemanticDiagnostics(fileName).concat(vercelService.getSyntacticDiagnostics(fileName));
    for (const diagnostic of diagnostics) {
      if (diagnostic.code === 2305 && diagnostic.file && diagnostic.file.fileName.includes("/apps/api/")) {
        const position = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start || 0);
        perFilePrismaErrors.push(`${path.relative(apiRoot, diagnostic.file.fileName)}:${position.line + 1} TS${diagnostic.code} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, " ")}`);
      }
    }
  }
  report("vercel-language-service.per-file.root-count", parsed.fileNames.length);
  report("vercel-language-service.per-file.prisma-export-errors", perFilePrismaErrors.length);
  report("vercel-language-service.per-file.prisma-error-samples", JSON.stringify([...new Set(perFilePrismaErrors)].slice(0, 30)));

  // Compare the programmatic diagnostics above with the exact tsc executable on PATH.
  const tscPath = tscCandidates[0];
  if (tscPath) {
    report("cli.tsc.realpath", fs.realpathSync(tscPath));
    const cli = spawnSync(tscPath, ["-p", configPath, "--pretty", "false"], {
      cwd: apiRoot,
      encoding: "utf8",
      timeout: 120000,
      maxBuffer: 20 * 1024 * 1024,
    });
    const cliOutput = `${cli.stdout || ""}${cli.stderr || ""}`;
    const cliLines = cliOutput.split(/\r?\n/).filter(Boolean);
    report("cli.tsc.status", cli.status);
    report("cli.tsc.signal", cli.signal || "none");
    report("cli.tsc.error-count", cliLines.filter((line) => /error TS\d+:/.test(line)).length);
    report("cli.tsc.prisma-export-error-count", cliLines.filter((line) => line.includes("error TS2305:") && line.includes("@prisma/client")).length);
    report("cli.tsc.first-errors", JSON.stringify(cliLines.filter((line) => /error TS\d+:/.test(line)).slice(0, 12)));
    if (cli.error) report("cli.tsc.spawn-error", cli.error.message);
  } else {
    report("cli.tsc.status", "NOT_FOUND");
  }

} catch (error) {
  console.error("[prisma-resolution] probe failed:", error && error.stack ? error.stack : error);
  process.exitCode = 1;
}
