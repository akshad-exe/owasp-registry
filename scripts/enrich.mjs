#!/usr/bin/env node

import { spawnSync } from "child_process";
import { readFileSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));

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

async function enrichRepo(repo) {
  const { org, repo: name } = repo;

  try {
    // Search for good-first-issue and help-wanted labels
    const [gfiResult, hwResult] = await Promise.all([
      ghApi(`/search/issues?q=repo:${org}/${name}+is:issue+is:open+label:"good first issue"&per_page=1`),
      ghApi(`/search/issues?q=repo:${org}/${name}+is:issue+is:open+label:"help wanted"&per_page=1`),
    ]);

    // Get all labels
    const labels = ghApi(`/repos/${org}/${name}/labels?per_page=100`);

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
      ghApi(`/repos/${org}/${name}/contents/CONTRIBUTING.md`).catch(() => null),
      ghApi(`/repos/${org}/${name}/contents/CODE_OF_CONDUCT.md`).catch(() => null),
      ghApi(`/repos/${org}/${name}/contents/SECURITY.md`).catch(() => null),
    ]);

    // Recent activity
    const repoInfo = ghApi(`/repos/${org}/${name}`);
    const pushedAt = new Date(repoInfo.pushed_at).getTime();
    const recentActivityDays = Math.floor((Date.now() - pushedAt) / (1000 * 60 * 60 * 24));

    return {
      ...repo,
      good_first_issues: gfiResult.total_count || 0,
      help_wanted: hwResult.total_count || 0,
      contribution_labels: contributionLabels,
      has_contributing: !!contributing,
      has_code_of_conduct: !!codeOfConduct,
      has_security_policy: !!securityPolicy,
      recent_activity_days: recentActivityDays,
    };
  } catch (e) {
    if (e.message.includes("403") || e.message.includes("404")) {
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
    console.warn(`Error enriching ${org}/${name}: ${e.message}`);
    return repo;
  }
}

async function main() {
  console.log("Enriching repositories with contribution metadata...\n");

  const repos = JSON.parse(readFileSync(`${__dirname}/../data/repositories.json`, "utf-8"));

  console.log(`Processing ${repos.length} repositories...\n`);

  const enriched = [];
  let processed = 0;

  for (const repo of repos) {
    if (repo.archived) {
      enriched.push({ ...repo, good_first_issues: 0, help_wanted: 0 });
      continue;
    }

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

    // Rate limit: ~10 requests/second for search
    await new Promise((r) => setTimeout(r, 500));
  }

  writeFileSync(`${__dirname}/../data/repositories.enriched.json`, JSON.stringify(enriched, null, 2));
  writeFileSync(`${__dirname}/../data/repositories.json`, JSON.stringify(enriched, null, 2));

  const withGFI = enriched.filter((r) => r.good_first_issues && r.good_first_issues > 0).length;
  const withHW = enriched.filter((r) => r.help_wanted && r.help_wanted > 0).length;
  const withContributing = enriched.filter((r) => r.has_contributing).length;
  const active = enriched.filter((r) => r.recent_activity_days && r.recent_activity_days < 90).length;

  console.log(`\nEnrichment complete!`);
  console.log(`  Repos with good-first-issues: ${withGFI}`);
  console.log(`  Repos with help-wanted: ${withHW}`);
  console.log(`  Repos with CONTRIBUTING.md: ${withContributing}`);
  console.log(`  Active (<90 days): ${active}`);
  console.log(`  Total processed: ${processed}`);
}

main().catch(console.error);