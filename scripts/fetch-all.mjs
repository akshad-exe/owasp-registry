#!/usr/bin/env node

import { spawnSync } from "child_process";
import { writeFileSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));

const KNOWN_ORGS = [
  "OWASP",
  "OWASP-Foundation",
  "CycloneDX",
  "DependencyTrack",
  "DefectDojo",
  "juice-shop",
  "owasp-amass",
  "owasp-modsecurity",
  "coreruleset",
  "owtf",
  "owaspsamm",
  "zaproxy",
  "corazawaf",
  "SasanLabs",
  "owasp-noir",
  "GenAI-Security-Project",
  "OWASP-ASI",
  "owasp-oasis",
];

function ghApi(endpoint, method = "GET", body) {
  const args = ["api", "--method", method, endpoint];
  if (body) {
    args.push("--input", "-");
  }
  const result = spawnSync("gh", args, {
    input: body ? JSON.stringify(body) : undefined,
    encoding: "utf-8",
    maxBuffer: 50 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(`gh api failed: ${result.stderr}`);
  }
  return JSON.parse(result.stdout);
}

function fetchOrg(login) {
  console.log(`Fetching org: ${login}...`);
  try {
    const org = ghApi(`/orgs/${login}`);
    return org;
  } catch (e) {
    if (e.message.includes("404")) {
      console.warn(`  Not found: ${login}`);
      return null;
    }
    throw e;
  }
}

function fetchAllReposForOrg(login) {
  console.log(`Fetching repos for ${login}...`);
  const allRepos = [];
  let page = 1;
  const perPage = 100;

  while (true) {
    const repos = ghApi(`/orgs/${login}/repos?per_page=${perPage}&page=${page}&type=public&sort=pushed&direction=desc`);
    if (repos.length === 0) break;
    allRepos.push(...repos);
    console.log(`  Page ${page}: ${repos.length} repos`);
    page++;
    if (page > 50) break;
  }
  return allRepos;
}

function classifyMaturity(login) {
  const flagship = ["OWASP", "CycloneDX", "DependencyTrack", "DefectDojo", "juice-shop", "owasp-amass", "owasp-modsecurity", "coreruleset", "owtf", "owaspsamm", "zaproxy"];
  if (flagship.includes(login)) return "flagship";
  if (login === "OWASP-Foundation") return "foundation";
  if (["corazawaf", "SasanLabs"].includes(login)) return "production";
  if (["owasp-noir", "GenAI-Security-Project", "OWASP-ASI", "owasp-oasis"].includes(login)) return "incubator";
  return "unknown";
}

async function main() {
  console.log("Fetching OWASP organizations via gh CLI...\n");

  const orgs = [];
  for (const login of KNOWN_ORGS) {
    const org = fetchOrg(login);
    if (org) {
      org.maturity = classifyMaturity(login);
      orgs.push(org);
    }
  }

  mkdirSync(`${__dirname}/../data`, { recursive: true });
  writeFileSync(`${__dirname}/../data/organizations.json`, JSON.stringify(orgs, null, 2));
  console.log(`\nSaved ${orgs.length} organizations`);

  console.log("\nFetching all repositories...\n");
  const allRepos = [];

  for (const org of orgs) {
    const repos = fetchAllReposForOrg(org.login);
    allRepos.push(...repos.map((r) => ({ ...r, org: org.login })));
  }

  const flatRepos = allRepos.map((r) => {
    const orgData = orgs.find((o) => o.login === r.org);
    return {
      org: r.org,
      repo: r.name,
      full_name: r.full_name,
      url: r.html_url,
      description: r.description,
      language: r.language,
      stars: r.stargazers_count,
      forks: r.forks_count,
      open_issues: r.open_issues_count,
      topics: r.topics || [],
      maturity: orgData?.maturity || "unknown",
      pushed_at: r.pushed_at,
      created_at: r.created_at,
      archived: r.archived,
      license: r.license?.spdx_id || null,
      default_branch: r.default_branch,
      has_discussions: r.has_discussions,
      has_wiki: r.has_wiki,
      has_projects: r.has_projects,
      size_kb: r.size,
      watchers: r.watchers_count,
    };
  });

  writeFileSync(`${__dirname}/../data/repositories.json`, JSON.stringify(flatRepos, null, 2));
  console.log(`\nSaved ${flatRepos.length} repositories`);

  const byOrgDir = `${__dirname}/../data/by-org`;
  mkdirSync(byOrgDir, { recursive: true });
  for (const org of orgs) {
    const orgRepos = flatRepos.filter((r) => r.org === org.login);
    writeFileSync(`${byOrgDir}/${org.login.toLowerCase()}.json`, JSON.stringify(orgRepos, null, 2));
  }
  console.log(`Split by org in data/by-org/`);

  const byLang = {};
  for (const r of flatRepos) {
    const lang = r.language || "Unknown";
    if (!byLang[lang]) byLang[lang] = [];
    byLang[lang].push(r);
  }
  const byLangDir = `${__dirname}/../data/by-language`;
  mkdirSync(byLangDir, { recursive: true });
  for (const [lang, repos] of Object.entries(byLang)) {
    const safeName = lang.replace(/[^a-z0-9]/gi, "-").toLowerCase();
    writeFileSync(`${byLangDir}/${safeName}.json`, JSON.stringify(repos, null, 2));
  }
  console.log(`Split by language in data/by-language/`);

  const stats = {
    total_orgs: orgs.length,
    total_repos: flatRepos.length,
    total_stars: flatRepos.reduce((a, r) => a + r.stars, 0),
    languages: Object.keys(byLang).length,
    by_maturity: orgs.reduce((a, o) => { a[o.maturity] = (a[o.maturity] || 0) + 1; return a; }, {}),
    top_langs: Object.entries(byLang)
      .map(([lang, repos]) => ({ lang, count: repos.length }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    fetched_at: new Date().toISOString(),
  };

  writeFileSync(`${__dirname}/../data/stats.json`, JSON.stringify(stats, null, 2));
  console.log("\nSummary:");
  console.log(JSON.stringify(stats, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});