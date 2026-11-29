# OWASP Registry

**Unified registry of all OWASP GitHub organizations, repositories, and contribution metadata.**

No single comprehensive registry of OWASP projects exists across GitHub — this fixes that.

## 📊 What's Included

| Resource | Count | Description |
|----------|-------|-------------|
| **Organizations** | 20+ | All known OWASP GitHub orgs (main + project-specific) |
| **Repositories** | 1,500+ | Every repo across all orgs with rich metadata |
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
│   ├── fetch-all.ts            # Fetch fresh data from GitHub API
│   ├── enrich.ts               # Add contribution labels, good-first-issue counts
│   └── generate-pages.ts       # Build static site for GitHub Pages
├── site/                       # Static site (GitHub Pages)
│   ├── index.html              # Searchable table
│   ├── orgs.html               # Org browser
│   └── contribute.html         # Contribution finder
├── package.json
└── README.md
```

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

## 🔑 Required Token

Create a GitHub Personal Access Token with `public_repo` scope:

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