# OWASP Registry

**Unified registry of all OWASP GitHub organizations, repositories, and contribution metadata.**

No single comprehensive registry of OWASP projects exists across GitHub — this fixes that.

## 📊 What's Included

| Resource | Count | Description |
|----------|-------|-------------|
| **Organizations** | 18 | All known OWASP GitHub orgs (main + project-specific) |
| **Repositories** | 1,874+ | Every repo across all orgs with rich metadata |
| **Contribution Data** | Per-repo | Good-first-issue counts, help-wanted, language, stars, activity |

## 🗂️ Data Structure

```
owasp-registry/
├── data/
│   ├── organizations.json      # All OWASP orgs with metadata
│   ├── repositories.json       # All repos (flattened, queryable)
│   ├── by-org/                 # Per-org repo lists
│   └── by-language/            # Repos grouped by language
├── scripts/
│   ├── fetch-all.mjs           # Fetch fresh data from GitHub API (gh CLI)
│   ├── enrich.mjs              # Add contribution labels, good-first-issue counts
│   └── generate-pages.mjs      # Build static site for GitHub Pages
├── site/                       # Static site (GitHub Pages)
│   ├── index.html              # Searchable table
│   ├── orgs.html               # Org browser
│   └── contribute.html         # Contribution finder
├── package.json
└── README.md
```

## 🏢 All OWASP Organizations (18)

| Org | Name | Maturity | Repos | Description |
|-----|------|----------|-------|-------------|
| [OWASP](https://github.com/OWASP) | The OWASP Foundation | 🏆 Flagship | 1,446 | Main foundation org — core projects, Top 10, Cheat Sheets |
| [OWASP-Foundation](https://github.com/OWASP-Foundation) | OWASP Foundation (Ops) | 🏛️ Foundation | 22 | Operations staff repos separate from community projects |
| [CycloneDX](https://github.com/CycloneDX) | CycloneDX BOM Standard | 🏆 Flagship | 70 | SBOM/SaaSBOM/CBOM/OBOM/VEX standard (ECMA-424) |
| [DependencyTrack](https://github.com/DependencyTrack) | Dependency-Track | 🏆 Flagship | 22 | Component analysis platform for supply chain risk |
| [DefectDojo](https://github.com/DefectDojo) | DefectDojo | 🏆 Flagship | 31 | DevSecOps, ASPM & Vulnerability Management |
| [juice-shop](https://github.com/juice-shop) | OWASP Juice Shop | 🏆 Flagship | 12 | Insecure web app for training, CTFs, tool testing |
| [owasp-amass](https://github.com/owasp-amass) | OWASP Amass | 🏆 Flagship | 10 | Attack Surface Mapping & Asset Discovery |
| [owasp-modsecurity](https://github.com/owasp-modsecurity) | OWASP ModSecurity | 🏆 Flagship | 9 | Open source WAF |
| [coreruleset](https://github.com/coreruleset) | CRS Project | 🏆 Flagship | 54 | Core Rule Set — first line of defense for WAFs |
| [owtf](https://github.com/owtf) | OWASP OWTF | 🏆 Flagship | 26 | Offensive Web Testing Framework |
| [owaspsamm](https://github.com/owaspsamm) | OWASP SAMM | 🏆 Flagship | 21 | Software Assurance Maturity Model |
| [zaproxy](https://github.com/zaproxy) | ZAP | 🏆 Flagship | 48 | Zed Attack Proxy — DAST scanner |
| [corazawaf](https://github.com/corazawaf) | Coraza WAF | 🚀 Production | 20 | Go-based Web Application Firewall |
| [SasanLabs](https://github.com/SasanLabs) | SasanLabs | 🚀 Production | 14 | Security training labs & vulnerable apps |
| [owasp-noir](https://github.com/owasp-noir) | OWASP Noir | 🌱 Incubator | 11 | Endpoint hunting, Shadow API discovery, Attack Surface mapping |
| [GenAI-Security-Project](https://github.com/GenAI-Security-Project) | GenAI Security Project | 🌱 Incubator | 16 | LLM/GenAI security, FinBot CTF, Top 10 for LLMs |
| [OWASP-ASI](https://github.com/OWASP-ASI) | Agentic Security Initiative | 🌱 Incubator | 2 | AI agent security research |
| [owasp-oasis](https://github.com/owasp-oasis) | OASIS | 🌱 Incubator | 40 | Open-source AI Security Improvement Squad |

**Maturity Legend:** 🏆 Flagship = Core/flagship projects | 🏛️ Foundation = Foundation ops | 🚀 Production = Production-ready | 🌱 Incubator = Incubating projects

Total: **1,874+ repositories** across all orgs.

## 🚀 Quick Start

```bash
# Install deps
npm install

# Fetch latest data from GitHub API (needs GH_TOKEN)
npm run fetch

# Enrich with contribution metadata
npm run enrich

# Build static site
npm run build

# Dev server
npm run dev
```

## 🔑 Authentication

Uses your existing **`gh` CLI auth** — no extra token needed:

```bash
gh auth status  # verify you're logged in
npm run fetch   # uses gh api under the hood
```

If you need a fresh token with `public_repo` scope:

```bash
export GH_TOKEN="ghp_xxx"
npm run fetch
```

## 📈 Data Fields

### Organization (`organizations.json`)
```json
{
  "login": "OWASP",
  "name": "OWASP Foundation",
  "url": "https://github.com/OWASP",
  "description": "Main foundation org",
  "public_repos": 1443,
  "followers": 12874,
  "verified": true,
  "created_at": "2009-11-20",
  "maturity": "flagship-hub",
  "project_count": 150,
  "top_repos": [...]
}
```

### Repository (`repositories.json`)
```json
{
  "org": "OWASP",
  "repo": "cve-lite-cli",
  "full_name": "OWASP/cve-lite-cli",
  "url": "https://github.com/OWASP/cve-lite-cli",
  "description": "Lightweight CVE scanner...",
  "language": "TypeScript",
  "stars": 42,
  "forks": 12,
  "open_issues": 38,
  "good_first_issues": 10,
  "help_wanted": 5,
  "labels": ["bug", "parser", "cli"],
  "maturity": "incubator",
  "topics": ["cve", "scanner", "sbom", "owasp"],
  "pushed_at": "2026-11-28",
  "created_at": "2023-04-15",
  "archived": false,
  "license": "MIT",
  "default_branch": "main",
  "has_discussions": true,
  "contribution_guide": "CONTRIBUTING.md"
}
```

## 🎯 Use Cases

- **Contributors**: Find good-first-issues across ALL OWASP projects in one place
- **Maintainers**: See where your project sits in the ecosystem
- **Researchers**: Analyze OWASP project distribution, language trends, activity
- **Students**: Discover projects matching your stack (Go, Rust, TS, Python, etc.)

## 🔄 Automation

- **Daily**: GitHub Action fetches fresh data
- **Weekly**: Enrichment runs (good-first-issue counts, label analysis)
- **On push**: Static site rebuilds and deploys to GitHub Pages

## 📄 License

MIT — data sourced from public GitHub API.

## 🤝 Contributing

PRs welcome! Add missing orgs, fix metadata, improve the site.

```bash
# Found a missing OWASP org?
# 1. Add to data/organizations.json
# 2. Run npm run fetch
# 3. PR the updated data/
```

---

**Live Site**: https://akshad-exe.github.io/owasp-registry/  
**API**: Raw JSON at `https://raw.githubusercontent.com/akshad-exe/owasp-registry/main/data/repositories.json`