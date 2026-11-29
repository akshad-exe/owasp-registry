import { Octokit } from "@octokit/rest";
import { readFileSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));

const GH_TOKEN = process.env.GH_TOKEN;
if (!GH_TOKEN) {
  console.error("❌ GH_TOKEN required");
  process.exit(1);
}

const octokit = new Octokit({ auth: GH_TOKEN });

interface RepoData {
  org: string;
  repo: string;
  full_name: string;
  url: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  open_issues: number;
  topics: string[];
  maturity: string;
  pushed_at: string;
  created_at: string;
  archived: boolean;
  license: string | null;
  default_branch: string;
  has_discussions: boolean;
  has_wiki: boolean;
  has_projects: boolean;
  size_kb: number;
  watchers: number;
  good_first_issues?: number;
  help_wanted?: number;
  contribution_labels?: string[];
  has_contributing?: boolean;
  has_code_of_conduct?: boolean;
  has_security_policy?: boolean;
  recent_activity_days?: number;
}

async function enrichRepo(repo: RepoData): Promise<RepoData> {
  const { org, repo: name } = repo;

  try {
    // Search for good-first-issue and help-wanted labels
    const [gfiResult, hwResult] = await Promise.all([
      octokit.rest.search.issuesAndPullRequests({
        q: `repo:${org}/${name} is:issue is:open label:"good first issue"`,
        per_page: 1,
      }),
      octokit.rest.search.issuesAndPullRequests({
        q: `repo:${org}/${name} is:issue is:open label:"help wanted"`,
        per_page: 1,
      }),
    ]);

    // Get all labels to find contribution-related ones
    const { data: labels } = await octokit.rest.issues.listLabelsForRepo({
      owner: org,
      repo: name,
      per_page: 100,
    });

    const contributionLabels = labels
      .map((l) => l.name.toLowerCase())
      .filter((name) =>
        [
          "good first issue",
          "help wanted",
          "bug",
          "enhancement",
          "documentation",
          "question",
          "feature",
          "security",
          "beginner",
          "easy",
          "starter",
          "first-timers-only",
          "up-for-grabs",
          "contributions welcome",
        ].some((kw) => name.includes(kw))
      );

    // Check for contributing files
    const [contributing, codeOfConduct, securityPolicy] = await Promise.all([
      octokit.rest.repos.getContent({ owner: org, repo: name, path: "CONTRIBUTING.md" }).catch(() => null),
      octokit.rest.repos.getContent({ owner: org, repo: name, path: "CODE_OF_CONDUCT.md" }).catch(() => null),
      octokit.rest.repos.getContent({ owner: org, repo: name, path: "SECURITY.md" }).catch(() => null),
    ]);

    // Recent activity (days since last push)
    const { data: repoInfo } = await octokit.rest.repos.get({ owner: org, repo: name });
    const pushedAt = new Date(repoInfo.pushed_at).getTime();
    const recentActivityDays = Math.floor((Date.now() - pushedAt) / (1000 * 60 * 60 * 24));

    return {
      ...repo,
      good_first_issues: gfiResult.data.total_count,
      help_wanted: hwResult.data.total_count,
      contribution_labels: contributionLabels,
      has_contributing: !!contributing,
      has_code_of_conduct: !!codeOfConduct,
      has_security_policy: !!securityPolicy,
      recent_activity_days: recentActivityDays,
    };
  } catch (e: any) {
    if (e.status === 403 || e.status === 404) {
      // Private or not found - return with defaults
      return {
        ...repo,
        good_first_issues: 0,
        help_wanted: 0,
        contribution_labels: [],
        has_contributing: false,
        has_code_of_conduct: false,
        has_security_policy: false,
        recent_activity_days: 999,
      };
    }
    console.warn(`⚠️  Error enriching ${org}/${name}: ${e.message}`);
    return repo;
  }
}

async function main() {
  console.log("🔧 Enriching repositories with contribution metadata...\n");

  const repos: RepoData[] = JSON.parse(
    readFileSync(`${__dirname}/../data/repositories.json`, "utf-8")
  );

  console.log(`Processing ${repos.length} repositories...\n`);

  const enriched: RepoData[] = [];
  let processed = 0;

  for (const repo of repos) {
    // Skip archived
    if (repo.archived) {
      enriched.push({ ...repo, good_first_issues: 0, help_wanted: 0 });
      continue;
    }

    // Skip huge repos with no recent activity (likely abandoned)
    if (repo.recent_activity_days && repo.recent_activity_days > 730) {
      enriched.push(repo);
      continue;
    }

    const e = await enrichRepo(repo);
    enriched.push(e);
    processed++;

    if (processed % 25 === 0) {
      console.log(`  Processed ${processed}/${repos.length}...`);
    }

    // Rate limit: ~50 requests/minute for search
    await new Promise((r) => setTimeout(r, 1500));
  }

  writeFileSync(
    `${__dirname}/../data/repositories.enriched.json`,
    JSON.stringify(enriched, null, 2)
  );

  // Also overwrite main file
  writeFileSync(
    `${__dirname}/../data/repositories.json`,
    JSON.stringify(enriched, null, 2)
  );

  // Stats
  const withGFI = enriched.filter((r) => r.good_first_issues && r.good_first_issues > 0).length;
  const withHW = enriched.filter((r) => r.help_wanted && r.help_wanted > 0).length;
  const withContributing = enriched.filter((r) => r.has_contributing).length;
  const active = enriched.filter((r) => r.recent_activity_days && r.recent_activity_days < 90).length;

  console.log(`\n✅ Enrichment complete!`);
  console.log(`  Repos with good-first-issues: ${withGFI}`);
  console.log(`  Repos with help-wanted: ${withHW}`);
  console.log(`  Repos with CONTRIBUTING.md: ${withContributing}`);
  console.log(`  Active (<90 days): ${active}`);
  console.log(`  Total processed: ${processed}`);
}

main().catch(console.error);