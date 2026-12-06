/**
 * Cálculo reproducible de las métricas de prueba (docs/criterios-aceptacion.md, secciones 2 y 3).
 *
 * Entradas:
 * - Informe JSON de Jest (npm run test:report → reports/jest-results.json).
 * - Resumen de cobertura (coverage/coverage-summary.json).
 * - Especificación de casos (docs/casos-prueba.md): fuente de los casos planificados y de la
 *   relación requisito → casos.
 *
 * Reglas de cómputo aplicadas:
 * - Las métricas F-01 a F-03 usan como unidad los casos del catálogo (CP-XX).
 * - Un caso está ejecutado si se ejecutaron todas sus pruebas (ninguna omitida) y aprobado si,
 *   además, todas se aprobaron. Las variantes parametrizadas no cuentan como casos.
 * - Las verificaciones VA y VF se informan por separado.
 *
 * Uso: node scripts/metricas.js [informe-jest.json] [coverage-summary.json]
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const resultsPath = resolve(process.argv[2] ?? join(ROOT, 'reports', 'jest-results.json'));
const coveragePath = resolve(process.argv[3] ?? join(ROOT, 'coverage', 'coverage-summary.json'));
const casesSpecPath = join(ROOT, 'docs', 'casos-prueba.md');

const ID_PATTERN = /\b((?:CP|VA|VF)-\d{2})\b/;

if (!existsSync(resultsPath)) {
  console.error(`No se encontró el informe de Jest: ${resultsPath}\nEjecute primero: npm run test:report`);
  process.exit(1);
}

const results = JSON.parse(readFileSync(resultsPath, 'utf8'));
const spec = parseSpecification(readFileSync(casesSpecPath, 'utf8'));
const byId = groupResultsById(results);

const percent = (part, total) => (total === 0 ? 'n/a' : `${((part / total) * 100).toFixed(2).replace('.', ',')} %`);
const line = (text = '') => console.log(text);

line('MÉTRICAS DE PRUEBA — task-manager-qa');
line(`Informe de Jest: ejecución iniciada el ${new Date(results.startTime).toISOString()}`);
line();

// 1. Catálogo académico
const catalog = spec.catalog.map(({ id, type }) => ({ id, type, ...summarize(byId.get(id)) }));
line('1. CASOS DEL CATÁLOGO ACADÉMICO');
printTable(['ID', 'Tipo', 'Pruebas', 'Aprobadas', 'Fallidas', 'Omitidas', 'Ejecutado', 'Resultado'], catalog.map((c) => [
  c.id, c.type, c.total, c.passed, c.failed, c.skipped, c.executed ? 'Sí' : 'No', c.result,
]));

const planned = catalog.length;
const executed = catalog.filter((c) => c.executed).length;
const approved = catalog.filter((c) => c.approved).length;
const recovery = catalog.filter((c) => c.type.startsWith('Recuperación'));
const recoveryApproved = recovery.filter((c) => c.approved).length;
const basic = catalog.filter((c) => ['CP-01', 'CP-02', 'CP-03', 'CP-04', 'CP-05'].includes(c.id));

line();
line(`F-01 Tasa de ejecución ........ ${executed}/${planned} = ${percent(executed, planned)}`);
line(`F-02 Casos aprobados .......... ${approved}/${executed} = ${percent(approved, executed)}`);
line(`     Positivos aprobados ...... ${countApproved(catalog, 'Positivo')}`);
line(`     Negativos/límite aprob. .. ${countApproved(catalog, 'Negativo', 'Límite')}`);
line(`     Recuperación aprobados ... ${recoveryApproved}/${recovery.length} = ${percent(recoveryApproved, recovery.length)}`);
line(`     Operaciones básicas (CP-01 a CP-05) aprobadas: ${basic.filter((c) => c.approved).length}/${basic.length}`);
line();

// 2. Verificaciones complementarias
for (const [title, ids] of [
  ['2. VERIFICACIONES ARQUITECTÓNICAS (VA)', spec.architecture],
  ['3. VERIFICACIONES COMPLEMENTARIAS DE FIABILIDAD (VF)', spec.reliability],
]) {
  const rows = ids.map((id) => ({ id, ...summarize(byId.get(id)) }));
  line(title);
  printTable(['ID', 'Pruebas', 'Aprobadas', 'Fallidas', 'Omitidas', 'Resultado'], rows.map((r) => [
    r.id, r.total, r.passed, r.failed, r.skipped, r.result,
  ]));
  line(`     Aprobadas: ${rows.filter((r) => r.approved).length}/${rows.length}`);
  line();
}

// 3. Cobertura de requisitos
const executedIds = new Set([...byId.keys()].filter((id) => summarize(byId.get(id)).executed));
const requirements = spec.requirements.map(({ id, cases }) => ({
  id,
  cases,
  evidence: cases.some((caseId) => executedIds.has(caseId)),
}));
const withEvidence = requirements.filter((r) => r.evidence);
line('4. COBERTURA DE REQUISITOS (F-03)');
line(`F-03 Requisitos con evidencia automatizada: ${withEvidence.length}/${requirements.length} = ${percent(withEvidence.length, requirements.length)}`);
for (const r of requirements.filter((req) => !req.evidence)) {
  line(`     Sin evidencia automatizada: ${r.id} (${r.cases.length ? r.cases.join(', ') : 'verificación manual'})`);
}
line();

// 4. Totales de Jest (dato descriptivo)
line('5. TOTALES DE JEST (dato descriptivo, incluye variantes parametrizadas)');
line(`     Suites: ${results.numTotalTestSuites} (aprobadas: ${results.numPassedTestSuites}, fallidas: ${results.numFailedTestSuites})`);
line(`     Pruebas: ${results.numTotalTests} (aprobadas: ${results.numPassedTests}, fallidas: ${results.numFailedTests}, omitidas: ${results.numPendingTests + results.numTodoTests})`);
const unidentified = byId.get(null) ?? [];
line(`     Pruebas sin identificador CP/VA/VF: ${unidentified.length}`);
for (const test of unidentified) line(`       - ${test.fullName}`);
line();

// 5. Cobertura de código
line('6. COBERTURA DE CÓDIGO (F-07)');
if (existsSync(coveragePath)) {
  const { total } = JSON.parse(readFileSync(coveragePath, 'utf8'));
  for (const [key, label] of [['statements', 'Sentencias'], ['branches', 'Ramas'], ['functions', 'Funciones'], ['lines', 'Líneas']]) {
    line(`     ${label.padEnd(11)} ${total[key].covered}/${total[key].total} = ${String(total[key].pct).replace('.', ',')} %`);
  }
} else {
  line(`     No se encontró ${coveragePath} (ejecute npm run test:report).`);
}

// ---------------------------------------------------------------------------

function parseSpecification(markdown) {
  const catalogEntries = [...markdown.matchAll(/^### (CP-\d{2})[^\n]*\n([\s\S]*?)(?=^### |^## )/gm)].map(([, id, body]) => ({
    id,
    type: body.match(/^\| Tipo \/ prioridad \| ([^/|]+?)\s*\//m)?.[1] ?? 'Sin tipo',
  }));
  const tableIds = (prefix) => [...new Set([...markdown.matchAll(new RegExp(`^\\| (${prefix}-\\d{2}) \\|`, 'gm'))].map(([, id]) => id))];
  const coverageSection = markdown.split(/^## 5\./m)[1] ?? '';
  const requirementRows = [...coverageSection.matchAll(/^\| (RN?F-\d{2}) \| (.*) \|$/gm)].map(([, id, text]) => ({
    id,
    cases: expandIds(text),
  }));
  return { catalog: catalogEntries, architecture: tableIds('VA'), reliability: tableIds('VF'), requirements: requirementRows };
}

/** Expande "VA-01 a VA-06" y listas de identificadores. */
function expandIds(text) {
  const ids = new Set(text.match(/\b(?:CP|VA|VF)-\d{2}\b/g) ?? []);
  for (const [, from, to] of text.matchAll(/\b((?:CP|VA|VF)-\d{2}) a ((?:CP|VA|VF)-\d{2})\b/g)) {
    const prefix = from.slice(0, 3);
    for (let n = Number(from.slice(3)); n <= Number(to.slice(3)); n++) ids.add(`${prefix}${String(n).padStart(2, '0')}`);
  }
  return [...ids].sort();
}

function groupResultsById(report) {
  const groups = new Map();
  for (const suite of report.testResults) {
    for (const assertion of suite.assertionResults) {
      const id = (assertion.ancestorTitles.join(' ').match(ID_PATTERN) ?? assertion.fullName.match(ID_PATTERN))?.[1] ?? null;
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(assertion);
    }
  }
  return groups;
}

function summarize(assertions = []) {
  const total = assertions.length;
  const passed = assertions.filter((a) => a.status === 'passed').length;
  const failed = assertions.filter((a) => a.status === 'failed').length;
  const skipped = total - passed - failed;
  const executedCase = total > 0 && skipped === 0;
  const approvedCase = executedCase && failed === 0;
  const result = total === 0 ? 'Sin pruebas' : !executedCase ? 'No ejecutado' : approvedCase ? 'Aprobado' : 'Fallido';
  return { total, passed, failed, skipped, executed: executedCase, approved: approvedCase, result };
}

function countApproved(cases, ...types) {
  const subset = cases.filter((c) => types.some((type) => c.type.startsWith(type)));
  return `${subset.filter((c) => c.approved).length}/${subset.length}`;
}

function printTable(headers, rows) {
  const widths = headers.map((header, i) => Math.max(header.length, ...rows.map((row) => String(row[i]).length)));
  const format = (cells) => cells.map((cell, i) => String(cell).padEnd(widths[i])).join('  ');
  line(format(headers));
  line(widths.map((w) => '-'.repeat(w)).join('  '));
  for (const row of rows) line(format(row));
}
