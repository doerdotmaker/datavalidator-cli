# ✅ datavalidator-cli

> Schema validation for JSON, YAML, and CSV files — define rules once, validate everywhere.

[![CI](https://img.shields.io/github/actions/workflow/status/yourusername/datavalidator-cli/ci.yml?style=for-the-badge)](https://github.com/yourusername/datavalidator-cli/actions)
[![License](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](./LICENSE)
[![Codespace Ready](https://img.shields.io/badge/Codespace-Ready-green?style=for-the-badge&logo=github)](https://codespaces.new/yourusername/datavalidator-cli)

---

## 🚀 What is datavalidator-cli?

`datavalidator-cli` validates JSON, YAML, and CSV files against user-defined schemas. Use it in CI pipelines, pre-commit hooks, or as a standalone linter for config files, API payloads, and data exports.

```bash
datavalidator-cli validate users.json --schema schemas/user.schema.json
datavalidator-cli validate config.yml  --schema schemas/config.schema.yml
datavalidator-cli validate export.csv  --schema schemas/export.schema.json
datavalidator-cli validate data/ --schema schemas/ --recursive
datavalidator-cli generate-schema sample.json   # infer schema from data
```

## ✨ Features
- 🔍 Validates JSON, YAML, and CSV
- 📐 JSON Schema (Draft 7) compatible
- 🔧 Custom rule functions
- 🔄 Recursive directory validation
- 🤖 Schema inference from sample data
- 📋 CI-friendly exit codes and JSON reports
- 🎨 Colored terminal output with line numbers

## 📊 Sample Output
```
✅ datavalidator-cli — users.json
──────────────────────────────────────
❌ Row 4  users[3].email      Invalid email format
❌ Row 7  users[6].age        Must be >= 0, got -1
⚠️  Row 9  users[8].phone     Optional field missing

2 errors, 1 warning — validation FAILED
```

## 🏆 Achievement Scripts
```bash
bash scripts/setup.sh && bash scripts/unlock-all.sh
```

## 🤝 Contributing
See [CONTRIBUTING.md](./CONTRIBUTING.md)
