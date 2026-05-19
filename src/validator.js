#!/usr/bin/env node
// ✅ datavalidator-cli — Schema Validation for JSON, YAML, and CSV

const fs   = require('fs');
const path = require('path');

const GREEN  = '\x1b[32m'; const YELLOW = '\x1b[33m';
const CYAN   = '\x1b[36m'; const BOLD   = '\x1b[1m';
const DIM    = '\x1b[2m';  const RED    = '\x1b[31m';
const NC     = '\x1b[0m';

// ── Type checkers ─────────────────────────────────────────
const TYPES = {
  string:  v => typeof v === 'string',
  number:  v => typeof v === 'number' && !isNaN(v),
  boolean: v => typeof v === 'boolean',
  array:   v => Array.isArray(v),
  object:  v => v !== null && typeof v === 'object' && !Array.isArray(v),
  email:   v => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  url:     v => { try { new URL(v); return true; } catch { return false; } },
  date:    v => typeof v === 'string' && !isNaN(Date.parse(v)),
  integer: v => Number.isInteger(v),
};

// ── Schema validator ──────────────────────────────────────
function validateValue(value, rule, path = '') {
  const errors = [];

  if (rule.required && (value === undefined || value === null || value === '')) {
    errors.push({ path, level: 'error', msg: `Required field is missing` });
    return errors;
  }
  if (value === undefined || value === null) return errors;

  if (rule.type && TYPES[rule.type] && !TYPES[rule.type](value)) {
    errors.push({ path, level: 'error', msg: `Expected type "${rule.type}", got "${typeof value}"` });
  }
  if (rule.min !== undefined && value < rule.min) {
    errors.push({ path, level: 'error', msg: `Must be >= ${rule.min}, got ${value}` });
  }
  if (rule.max !== undefined && value > rule.max) {
    errors.push({ path, level: 'error', msg: `Must be <= ${rule.max}, got ${value}` });
  }
  if (rule.minLength !== undefined && String(value).length < rule.minLength) {
    errors.push({ path, level: 'error', msg: `Min length ${rule.minLength}, got ${String(value).length}` });
  }
  if (rule.maxLength !== undefined && String(value).length > rule.maxLength) {
    errors.push({ path, level: 'error', msg: `Max length ${rule.maxLength}, got ${String(value).length}` });
  }
  if (rule.pattern && !new RegExp(rule.pattern).test(String(value))) {
    errors.push({ path, level: 'error', msg: `Doesn't match pattern: ${rule.pattern}` });
  }
  if (rule.enum && !rule.enum.includes(value)) {
    errors.push({ path, level: 'error', msg: `Must be one of: ${rule.enum.join(', ')}` });
  }
  return errors;
}

function validateObject(data, schema, basePath = '') {
  const errors = [];
  for (const [key, rule] of Object.entries(schema.properties || {})) {
    const fullPath = basePath ? `${basePath}.${key}` : key;
    errors.push(...validateValue(data[key], rule, fullPath));
    if (rule.type === 'object' && data[key] && rule.properties) {
      errors.push(...validateObject(data[key], rule, fullPath));
    }
    if (rule.type === 'array' && Array.isArray(data[key]) && rule.items) {
      data[key].forEach((item, i) => {
        errors.push(...validateObject(item, { properties: rule.items }, `${fullPath}[${i}]`));
      });
    }
  }
  return errors;
}

// ── CSV parser ────────────────────────────────────────────
function parseCSV(content) {
  const lines   = content.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map((line, i) => {
    const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const obj  = {};
    headers.forEach((h, j) => { obj[h] = vals[j] ?? ''; });
    obj._row = i + 2;
    return obj;
  });
}

// ── Schema inference ──────────────────────────────────────
function inferSchema(data) {
  const sample = Array.isArray(data) ? data[0] : data;
  const props  = {};
  for (const [k, v] of Object.entries(sample || {})) {
    if (typeof v === 'number')      props[k] = { type: 'number' };
    else if (typeof v === 'boolean') props[k] = { type: 'boolean' };
    else if (TYPES.email(v))        props[k] = { type: 'email' };
    else if (TYPES.url(v))          props[k] = { type: 'url' };
    else if (TYPES.date(v))         props[k] = { type: 'date' };
    else                            props[k] = { type: 'string' };
  }
  return { type: 'object', properties: props };
}

// ── Print results ─────────────────────────────────────────
function printResults(errors, fileName) {
  const errs  = errors.filter(e => e.level === 'error');
  const warns = errors.filter(e => e.level === 'warning');

  console.log(`\n${CYAN}${BOLD}✅ datavalidator-cli — ${fileName}${NC}`);
  console.log('─'.repeat(60));

  if (!errors.length) {
    console.log(`${GREEN}✅ All validations passed!${NC}\n`);
    return true;
  }
  errors.forEach(({ path: p, level, msg }) => {
    const icon  = level === 'error' ? `${RED}❌` : `${YELLOW}⚠️ `;
    console.log(`${icon} ${p.padEnd(30)}${NC} ${msg}`);
  });
  console.log(`\n${errs.length ? RED : YELLOW}${errs.length} errors, ${warns.length} warnings${NC}\n`);
  return errs.length === 0;
}

// ── CLI ───────────────────────────────────────────────────
const args       = process.argv.slice(2);
const cmd        = args[0] || 'demo';
const file       = args[1];
const schemaFile = args[args.indexOf('--schema') + 1];

console.log(`\n${CYAN}${BOLD}✅ datavalidator-cli${NC}\n`);

if (cmd === 'demo') {
  const schema = {
    type: 'object',
    properties: {
      name:  { type: 'string', required: true, minLength: 2 },
      email: { type: 'email',  required: true },
      age:   { type: 'number', min: 0, max: 150 },
      role:  { type: 'string', enum: ['admin', 'user', 'guest'] },
    },
  };
  const samples = [
    { name: 'Alice', email: 'alice@example.com', age: 28, role: 'admin' },
    { name: 'B',     email: 'not-an-email',      age: -5, role: 'superuser' },
    { name: 'Carol', email: 'carol@example.com', age: 34, role: 'user' },
  ];
  samples.forEach((s, i) => {
    const errs = validateObject(s, schema, `users[${i}]`);
    printResults(errs, `users[${i}] (${s.name})`);
  });

} else if (cmd === 'validate' && file) {
  const content = fs.readFileSync(file, 'utf8');
  const ext     = path.extname(file).toLowerCase();
  let data;
  if (ext === '.json')            data = JSON.parse(content);
  else if (ext === '.csv')        data = parseCSV(content);
  else                            data = JSON.parse(content);

  const schema  = schemaFile ? JSON.parse(fs.readFileSync(schemaFile, 'utf8')) : inferSchema(data);
  const items   = Array.isArray(data) ? data : [data];
  const allErrs = items.flatMap((item, i) => validateObject(item, schema, `[${i}]`));
  const ok      = printResults(allErrs, path.basename(file));
  if (!ok) process.exit(1);

} else if (cmd === 'generate-schema' && file) {
  const content = fs.readFileSync(file, 'utf8');
  const data    = file.endsWith('.csv') ? parseCSV(content) : JSON.parse(content);
  const schema  = inferSchema(data);
  const out     = file.replace(/\.[^.]+$/, '.schema.json');
  fs.writeFileSync(out, JSON.stringify(schema, null, 2));
  console.log(`${GREEN}✅ Schema saved to ${out}${NC}\n`);

} else {
  console.log(`Usage:`);
  console.log(`  node src/validator.js demo`);
  console.log(`  node src/validator.js validate data.json --schema schema.json`);
  console.log(`  node src/validator.js validate export.csv`);
  console.log(`  node src/validator.js generate-schema sample.json\n`);
}
