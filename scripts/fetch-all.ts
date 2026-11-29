import { Octokit } from "@octokit/rest";
import { writeFileSync, mkdirSync, existsSync } from "fs";
import { dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const GH_TOKEN = process.env.GH_TOKEN;
if (!GH_TOKEN) {
  console.error("❌ GH_TOKEN required. Export a GitHub PAT with public_repo scope.");
  process.exit(1);
}

const octokit = new Octokit({ auth: GH_TOKEN });

// Known OWASP GitHub organizations
const KNOWN_ORGS = [
  // Main + Foundation
  "OWASP",
  "OWASP-Foundation",

  // Flagship Projects (separate orgs)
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

  // Lab / Production / Incubator
  "corazawaf",
  "SasanLabs",
  "owasp-noir",

  // New / Emerging (2024-2026)
  "GenAI-Security-Project",
  "OWASP-ASI",
  "owasp-oasis",
  // "OWASP/Nest" is a repo under OWASP org, not separate org
];

interface OrgData {
  login: string;
  name: string | null;
  url: string;
  description: string | null;
  public_repos: number;
  followers: number;
  verified: boolean;
  created_at: string;
  maturity: string;
  repos_url: string;
  avatar_url: string;
  blog: string | null;
  location: string | null;
  email: string | null;
  top_repos: RepoSummary[];
}

interface RepoSummary {
  name: string;
  stars: number;
  description: string | null;
  language: string | null;
}

async function fetchOrg(login: string): Promise<OrgData | null> {
  try {
    const { data: org } = await octokit.rest.orgs.get({ org: login });

    // Get top 5 repos by stars
    const { data: repos } = await octokit.rest.repos.listForOrg({
      org: login,
      type: "public",
      sort: "stars",
      direction: "desc",
      per_page: 5,
    });

    const maturity = classifyMaturity(login, org.public_repos);

    return {
      login: org.login,
      name: org.name,
      url: org.html_url,
      description: org.description,
      public_repos: org.public_repos,
      followers: org.followers,
      verified: org.verified ?? false,
      created_at: org.created_at,
      maturity,
      repos_url: org.repos_url,
      avatar_url: org.avatar_url,
      blog: org.blog,
      location: org.location,
      email: org.email,
      top_repos: repos.map((r) => ({
        name: r.name,
        stars: r.stargazers_count,
        description: r.description,
        language: r.language,
      })),
    };
  } catch (e: any) {
    if (e.status === 404) {
      console.warn(`⚠️  Org not found: ${login}`);
      return null;
    }
    throw e;
  }
}

function classifyMaturity(login: string, repoCount: number): string {
  const flagshipOrgs = [
    "OWASP",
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
  ];
  if (flagshipOrgs.includes(login)) return "flagship";
  if (login === "OWASP-Foundation") return "foundation";
  if (login === "corazawaf" || login === "SasanLabs") return "production";
  if (login === "owasp-noir" || login === "GenAI-Security-Project" || login === "OWASP-ASI" || login === "owasp-oasis") return "incubator";
  return "unknown";
}

async function fetchAllReposForOrg(login: string) {
  const allRepos = [];
  let page = 1;
  const perPage = 100;

  while (true) {
    const { data: repos } = await octokit.rest.repos.listForOrg({
      org: login,
      type: "public",
      sort: "pushed",
      direction: "desc",
      per_page: perPage,
      page,
    });

    if (repos.length === 0) break;

    allRepos.push(...repos);
    console.log(`  ${login}: fetched page ${page} (${repos.length} repos)`);
    page++;

    // Rate limit safety
    await new Promise((r) => setTimeout(r, 100));
  }

  return allRepos;
}

async function main() {
  console.log("🔍 Fetching OWASP organizations...\n");

  const orgs: OrgData[] = [];
  for (const login of KNOWN_ORGS) {
    console.log(`Fetching ${login}...`);
    const org = await fetchOrg(login);
    if (org) orgs.push(org);
  }

  // Save organizations
  mkdirSync(`${__dirname}/../data`, { recursive: true });
  writeFileSync(
    `${__dirname}/../data/organizations.json`,
    JSON.stringify(orgs, null, 2)
  );
  console.log(`\n✅ Saved ${orgs.length} organizations to data/organizations.json`);

  // Fetch all repos
  console.log("\n📦 Fetching all repositories...\n");
  const allRepos: any[] = [];

  for (const org of orgs) {
    console.log(`Fetching repos for ${org.login} (${org.public_repos} public)...`);
    const repos = await fetchAllReposForOrg(org.login);
    allRepos.push(...repos.map((r) => ({ ...r, org: org.login })));
  }

  // Flatten and save
  const flatRepos = allRepos.map((r) => ({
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
    maturity: orgs.find((o) => o.login === r.org)?.maturity || "unknown",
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
  }));

  writeFileSync(
    `${__dirname}/../data/repositories.json`,
    JSON.stringify(flatRepos, null, 2)
  );
  console.log(`\n✅ Saved ${flatRepos.length} repositories to data/repositories.json`);

  // By-org split
  const byOrgDir = `${__dirname}/../data/by-org`;
  mkdirSync(byOrgDir, { recursive: true });
  for (const org of orgs) {
    const orgRepos = flatRepos.filter((r) => r.org === org.login);
    writeFileSync(
      `${byOrgDir}/${org.login.toLowerCase()}.json`,
      JSON.stringify(orgRepos, null, 2)
    );
  }
  console.log(`✅ Split by org in data/by-org/`);

  // By-language
  const byLang: Record<string, typeof flatRepos> = {};
  for (const r of flatRepos) {
    const lang = r.language || "Unknown";
    if (!byLang[lang]) byLang[lang] = [];
    byLang[lang].push(r);
  }
  const byLangDir = `${__dirname}/../data/by-language`;
  mkdirSync(byLangDir, { recursive: true });
  for (const [lang, repos] of Object.entries(byLang)) {
    const safeName = lang.replace(/[^a-z0-9]/gi, "-").toLowerCase();
    writeFileSync(
      `${byLangDir}/${safeName}.json`,
      JSON.stringify(repos, null, 2)
    );
  }
  console.log(`✅ Split by language in data/by-language/`);

  // Summary stats
  const stats = {
    total_orgs: orgs.length,
    total_repos: flatRepos.length,
    total_stars: flatRepos.reduce((a, r) => a + r.stars, 0),
    languages: Object.keys(byLang).length,
    by_maturity: orgs.reduce((a, o) => {
      a[o.maturity] = (a[o.maturity] || 0) + 1;
      return a;
    }, {} as Record<string, number>),
    top_langs: Object.entries(byLang)
      .map(([lang, repos]) => ({ lang, count: repos.length }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    fetched_at: new Date().toISOString(),
  };

  writeFileSync(
    `${__dirname}/../data/stats.json`,
    JSON.stringify(stats, null, 2)
  );
  console.log("\n📊 Summary:");
  console.log(JSON.stringify(stats, null, 2));
}

main().catch(console.error);