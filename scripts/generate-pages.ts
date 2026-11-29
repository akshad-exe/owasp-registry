import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));

interface Repo {
  org: string;
  repo: string;
  full_name: string;
  url: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  open_issues: number;
  good_first_issues: number;
  help_wanted: number;
  contribution_labels: string[];
  has_contributing: boolean;
  has_code_of_conduct: boolean;
  has_security_policy: boolean;
  recent_activity_days: number;
  maturity: string;
  topics: string[];
  pushed_at: string;
  archived: boolean;
}

interface Org {
  login: string;
  name: string | null;
  url: string;
  description: string | null;
  public_repos: number;
  followers: number;
  verified: boolean;
  created_at: string;
  maturity: string;
  avatar_url: string;
  top_repos: { name: string; stars: number; description: string | null; language: string | null }[];
}

function main() {
  console.log("🏗️  Generating static site...\n");

  const repos: Repo[] = JSON.parse(
    readFileSync(`${__dirname}/../data/repositories.json`, "utf-8")
  );
  const orgs: Org[] = JSON.parse(
    readFileSync(`${__dirname}/../data/organizations.json`, "utf-8")
  );

  const siteDir = `${__dirname}/../site`;
  mkdirSync(siteDir, { recursive: true });

  // Generate index.html (main searchable table)
  generateIndexHtml(siteDir, repos, orgs);
  // Generate orgs.html
  generateOrgsHtml(siteDir, orgs, repos);
  // Generate contribute.html (contribution finder)
  generateContributeHtml(siteDir, repos);
  // Generate data.js for client-side filtering
  generateDataJs(siteDir, repos, orgs);

  console.log(`✅ Static site generated in ${siteDir}/`);
}

function generateIndexHtml(dir: string, repos: Repo[], orgs: Org[]) {
  const totalRepos = repos.length;
  const totalOrgs = orgs.length;
  const totalStars = repos.reduce((a, r) => a + r.stars, 0);
  const withGFI = repos.filter((r) => r.good_first_issues > 0).length;
  const active = repos.filter((r) => r.recent_activity_days < 90).length;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>OWASP Registry — All OWASP GitHub Organizations & Repositories</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #0d1117; --bg-elevated: #161b22; --border: #30363d;
      --fg: #e6edf3; --fg-muted: #8b949e; --accent: #58a6ff;
      --accent-hover: #79b8ff; --success: #3fb950; --warning: #d29922;
      --danger: #f85149; --card: #161b22;
    }
    body { font-family: 'Inter', sans-serif; background: var(--bg); color: var(--fg); line-height: 1.6; min-height: 100vh; }
    .container { max-width: 1400px; margin: 0 auto; padding: 2rem; }
    header { margin-bottom: 2rem; }
    h1 { font-size: 2.5rem; font-weight: 700; background: linear-gradient(135deg, var(--accent), #a371f7); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    .subtitle { color: var(--fg-muted); margin-top: 0.5rem; font-size: 1.1rem; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; margin: 2rem 0; }
    .stat-card { background: var(--card); border: 1px solid var(--border); border-radius: 8px; padding: 1.5rem; }
    .stat-value { font-size: 2rem; font-weight: 700; font-family: 'JetBrains Mono', monospace; color: var(--accent); }
    .stat-label { color: var(--fg-muted); font-size: 0.875rem; margin-top: 0.25rem; }
    .controls { display: flex; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.5rem; align-items: center; }
    .search-box { flex: 1; min-width: 250px; }
    input, select { width: 100%; padding: 0.75rem 1rem; background: var(--bg); border: 1px solid var(--border); border-radius: 6px; color: var(--fg); font-family: inherit; font-size: 0.9rem; }
    input:focus, select:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px rgba(88,166,255,0.2); }
    select { cursor: pointer; }
    .table-wrap { overflow-x: auto; background: var(--card); border: 1px solid var(--border); border-radius: 8px; }
    table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
    th, td { padding: 0.75rem 1rem; text-align: left; border-bottom: 1px solid var(--border); }
    th { background: var(--bg); font-weight: 600; color: var(--fg-muted); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; position: sticky; top: 0; z-index: 1; }
    tr:hover td { background: rgba(88,166,255,0.05); }
    tr.hidden { display: none; }
    .repo-link { color: var(--accent); text-decoration: none; font-weight: 500; font-family: 'JetBrains Mono', monospace; font-size: 0.85rem; }
    .repo-link:hover { text-decoration: underline; }
    .org-badge { display: inline-block; padding: 0.15rem 0.5rem; background: var(--bg); border: 1px solid var(--border); border-radius: 4px; font-size: 0.7rem; font-weight: 600; color: var(--fg-muted); }
    .maturity { display: inline-block; padding: 0.15rem 0.5rem; border-radius: 4px; font-size: 0.65rem; font-weight: 700; text-transform: uppercase; }
    .maturity-flagship { background: rgba(63,185,80,0.2); color: var(--success); border: 1px solid var(--success); }
    .maturity-production { background: rgba(88,166,255,0.2); color: var(--accent); border: 1px solid var(--accent); }
    .maturity-incubator { background: rgba(210,153,34,0.2); color: var(--warning); border: 1px solid var(--warning); }
    .maturity-foundation { background: rgba(163,113,247,0.2); color: #a371f7; border: 1px solid #a371f7; }
    .maturity-unknown { background: var(--border); color: var(--fg-muted); }
    .gfi-badge { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.15rem 0.5rem; background: rgba(63,185,80,0.15); color: var(--success); border-radius: 4px; font-size: 0.7rem; font-weight: 600; }
    .lang { font-family: 'JetBrains Mono', monospace; font-size: 0.75rem; color: var(--fg-muted); }
    .stars { font-family: 'JetBrains Mono', monospace; color: var(--warning); }
    .desc { max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--fg-muted); font-size: 0.8rem; }
    .topics { display: flex; flex-wrap: wrap; gap: 0.25rem; }
    .topic { font-size: 0.6rem; padding: 0.1rem 0.35rem; background: var(--bg); border: 1px solid var(--border); border-radius: 3px; color: var(--fg-muted); }
    footer { margin-top: 3rem; padding-top: 2rem; border-top: 1px solid var(--border); color: var(--fg-muted); font-size: 0.85rem; text-align: center; }
    .footer-links { display: flex; justify-content: center; gap: 2rem; margin-top: 1rem; flex-wrap: wrap; }
    .footer-links a { color: var(--accent); text-decoration: none; }
    .footer-links a:hover { text-decoration: underline; }
    @media (max-width: 768px) { .container { padding: 1rem; } h1 { font-size: 1.75rem; } th, td { padding: 0.5rem; } .desc { max-width: 150px; } }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>OWASP Registry</h1>
      <p class="subtitle">Unified registry of all OWASP GitHub organizations, repositories, and contribution opportunities</p>
    </header>

    <div class="stats">
      <div class="stat-card"><div class="stat-value">${totalOrgs}</div><div class="stat-label">Organizations</div></div>
      <div class="stat-card"><div class="stat-value">${totalRepos.toLocaleString()}</div><div class="stat-label">Repositories</div></div>
      <div class="stat-card"><div class="stat-value">${totalStars.toLocaleString()}</div><div class="stat-label">Total Stars</div></div>
      <div class="stat-card"><div class="stat-value">${withGFI}</div><div class="stat-label">With Good First Issues</div></div>
      <div class="stat-card"><div class="stat-value">${active}</div><div class="stat-label">Active (<90 days)</div></div>
    </div>

    <div class="controls">
      <div class="search-box">
        <input type="search" id="search" placeholder="Search repos, orgs, descriptions, topics..." aria-label="Search">
      </div>
      <select id="org-filter" aria-label="Filter by organization">
        <option value="">All Organizations</option>
        ${[...new Set(repos.map(r => r.org))].sort().map(o => `<option value="${o}">${o}</option>`).join('')}
      </select>
      <select id="maturity-filter" aria-label="Filter by maturity">
        <option value="">All Maturity Levels</option>
        <option value="flagship">Flagship</option>
        <option value="production">Production</option>
        <option value="incubator">Incubator</option>
        <option value="foundation">Foundation</option>
      </select>
      <select id="lang-filter" aria-label="Filter by language">
        <option value="">All Languages</option>
        ${[...new Set(repos.map(r => r.language).filter(Boolean))].sort().map(l => `<option value="${l}">${l}</option>`).join('')}
      </select>
      <select id="gfi-filter" aria-label="Filter by contribution labels">
        <option value="">All</option>
        <option value="gfi">Has Good First Issues</option>
        <option value="hw">Has Help Wanted</option>
        <option value="contributing">Has CONTRIBUTING.md</option>
      </select>
    </div>

    <div class="table-wrap">
      <table id="repo-table">
        <thead>
          <tr>
            <th>Repository</th>
            <th>Org</th>
            <th>Maturity</th>
            <th>Language</th>
            <th>★ Stars</th>
            <th>Good First Issues</th>
            <th>Description</th>
            <th>Topics</th>
            <th>Last Push</th>
          </tr>
        </thead>
        <tbody>
          ${repos.map(r => `
            <tr data-org="${r.org}" data-maturity="${r.maturity}" data-lang="${r.language || ''}" data-gfi="${r.good_first_issues > 0}" data-hw="${r.help_wanted > 0}" data-contributing="${r.has_contributing}">
              <td><a href="${r.url}" target="_blank" rel="noopener" class="repo-link">${r.org}/${r.repo}</a></td>
              <td><span class="org-badge">${r.org}</span></td>
              <td><span class="maturity maturity-${r.maturity}">${r.maturity}</span></td>
              <td><span class="lang">${r.language || '—'}</span></td>
              <td class="stars">${r.stars.toLocaleString()}</td>
              <td>${r.good_first_issues > 0 ? `<span class="gfi-badge">${r.good_first_issues} GFI</span>` : (r.help_wanted > 0 ? `<span class="gfi-badge" style="background:rgba(210,153,34,0.15);color:var(--warning);border-color:var(--warning);">${r.help_wanted} HW</span>` : '—')}</td>
              <td class="desc" title="${(r.description || '').replace(/"/g, '"')}">${r.description || '—'}</td>
              <td><div class="topics">${r.topics.slice(0, 5).map(t => `<span class="topic">${t}</span>`).join('')}${r.topics.length > 5 ? `<span class="topic">+${r.topics.length - 5}</span>` : ''}</div></td>
              <td style="font-family:'JetBrains Mono',monospace;font-size:0.75rem;color:var(--fg-muted);">${r.pushed_at ? new Date(r.pushed_at).toLocaleDateString() : '—'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <footer>
      <p>Data sourced from GitHub API • Updated automatically via GitHub Actions</p>
      <div class="footer-links">
        <a href="orgs.html">Browse Organizations</a>
        <a href="contribute.html">Find Contributions</a>
        <a href="https://github.com/akshad-exe/owasp-registry" target="_blank" rel="noopener">Source Code</a>
        <a href="https://owasp.org" target="_blank" rel="noopener">OWASP.org</a>
      </div>
    </footer>
  </div>

  <script src="data.js"></script>
  <script>
    const table = document.getElementById('repo-table');
    const rows = table.querySelectorAll('tbody tr');
    const search = document.getElementById('search');
    const orgFilter = document.getElementById('org-filter');
    const maturityFilter = document.getElementById('maturity-filter');
    const langFilter = document.getElementById('lang-filter');
    const gfiFilter = document.getElementById('gfi-filter');

    function filter() {
      const q = search.value.toLowerCase();
      const org = orgFilter.value;
      const maturity = maturityFilter.value;
      const lang = langFilter.value;
      const gfi = gfiFilter.value;

      rows.forEach(row => {
        const text = row.innerText.toLowerCase();
        const matchSearch = !q || text.includes(q);
        const matchOrg = !org || row.dataset.org === org;
        const matchMaturity = !maturity || row.dataset.maturity === maturity;
        const matchLang = !lang || row.dataset.lang === lang;
        const matchGfi = !gfi || (gfi === 'gfi' && row.dataset.gfi === 'true') || (gfi === 'hw' && row.dataset.hw === 'true') || (gfi === 'contributing' && row.dataset.contributing === 'true');
        row.classList.toggle('hidden', !(matchSearch && matchOrg && matchMaturity && matchLang && matchGfi));
      });
    }

    [search, orgFilter, maturityFilter, langFilter, gfiFilter].forEach(el => el.addEventListener('input', filter));
  </script>
</body>
</html>`;

  writeFileSync(`${dir}/index.html`, html);
  console.log("  ✅ index.html");
}

function generateOrgsHtml(dir: string, orgs: Org[], repos: Repo[]) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Organizations — OWASP Registry</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --bg: #0d1117; --bg-elevated: #161b22; --border: #30363d; --fg: #e6edf3; --fg-muted: #8b949e; --accent: #58a6ff; --success: #3fb950; --warning: #d29922; --card: #161b22; }
    body { font-family: 'Inter', sans-serif; background: var(--bg); color: var(--fg); line-height: 1.6; min-height: 100vh; }
    .container { max-width: 1000px; margin: 0 auto; padding: 2rem; }
    header { margin-bottom: 2rem; }
    h1 { font-size: 2rem; font-weight: 700; }
    .back { display: inline-block; margin-bottom: 1rem; color: var(--accent); text-decoration: none; font-size: 0.9rem; }
    .back:hover { text-decoration: underline; }
    .org-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 1.5rem; }
    .org-card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 1.5rem; transition: transform 0.2s, box-shadow 0.2s; }
    .org-card:hover { transform: translateY(-4px); box-shadow: 0 12px 24px rgba(0,0,0,0.3); }
    .org-header { display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem; }
    .org-avatar { width: 56px; height: 56px; border-radius: 8px; }
    .org-info h2 { font-size: 1.1rem; font-weight: 600; }
    .org-info p { color: var(--fg-muted); font-size: 0.85rem; }
    .maturity { display: inline-block; padding: 0.2rem 0.6rem; border-radius: 4px; font-size: 0.65rem; font-weight: 700; text-transform: uppercase; }
    .maturity-flagship { background: rgba(63,185,80,0.2); color: var(--success); border: 1px solid var(--success); }
    .maturity-production { background: rgba(88,166,255,0.2); color: var(--accent); border: 1px solid var(--accent); }
    .maturity-incubator { background: rgba(210,153,34,0.2); color: var(--warning); border: 1px solid var(--warning); }
    .maturity-foundation { background: rgba(163,113,247,0.2); color: #a371f7; border: 1px solid #a371f7; }
    .org-stats { display: flex; gap: 1.5rem; margin: 1rem 0; font-size: 0.85rem; color: var(--fg-muted); }
    .org-stat { display: flex; align-items: center; gap: 0.35rem; }
    .org-stat strong { color: var(--fg); font-family: 'JetBrains Mono', monospace; }
    .top-repos { margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border); }
    .top-repos h4 { font-size: 0.8rem; color: var(--fg-muted); margin-bottom: 0.5rem; text-transform: uppercase; letter-spacing: 0.05em; }
    .top-repo { display: flex; justify-content: space-between; align-items: center; padding: 0.35rem 0; font-size: 0.8rem; }
    .top-repo a { color: var(--accent); text-decoration: none; font-family: 'JetBrains Mono', monospace; }
    .top-repo a:hover { text-decoration: underline; }
    .top-repo span { color: var(--warning); font-family: 'JetBrains Mono', monospace; }
    footer { margin-top: 3rem; padding-top: 2rem; border-top: 1px solid var(--border); color: var(--fg-muted); font-size: 0.85rem; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <a href="index.html" class="back">← Back to Registry</a>
      <h1>OWASP Organizations</h1>
      <p style="color: var(--fg-muted); margin-top: 0.5rem;">${orgs.length} organizations • ${repos.length} total repositories</p>
    </header>

    <div class="org-grid">
      ${orgs.map(org => {
        const orgRepos = repos.filter(r => r.org === org.login);
        const gfiCount = orgRepos.filter(r => r.good_first_issues > 0).length;
        const hwCount = orgRepos.filter(r => r.help_wanted > 0).length;
        return `
        <div class="org-card">
          <div class="org-header">
            <img src="${org.avatar_url}" alt="" class="org-avatar">
            <div class="org-info">
              <h2>${org.name || org.login}</h2>
              <p>${org.login}</p>
            </div>
            <span class="maturity maturity-${org.maturity}">${org.maturity}</span>
          </div>
          <div class="org-stats">
            <span class="org-stat"><strong>${org.public_repos}</strong> repos</span>
            <span class="org-stat"><strong>${org.followers.toLocaleString()}</strong> followers</span>
            <span class="org-stat"><strong>${gfiCount}</strong> GFI</span>
            <span class="org-stat"><strong>${hwCount}</strong> Help Wanted</span>
          </div>
          <div class="top-repos">
            <h4>Top Repositories</h4>
            ${org.top_repos.slice(0, 3).map(r => `
              <div class="top-repo">
                <a href="https://github.com/${org.login}/${r.name}" target="_blank" rel="noopener">${r.name}</a>
                <span>★ ${r.stars}</span>
              </div>
            `).join('')}
          </div>
          <div style="margin-top: 1rem;">
            <a href="https://github.com/${org.login}" target="_blank" rel="noopener" style="color: var(--accent); text-decoration: none; font-size: 0.85rem;">View all repositories →</a>
          </div>
        </div>
        `;
      }).join('')}
    </div>

    <footer>
      <p>Data sourced from GitHub API • <a href="https://github.com/akshad-exe/owasp-registry" target="_blank" rel="noopener" style="color: var(--accent);">Source</a></p>
    </footer>
  </div>
</body>
</html>`;

  writeFileSync(`${dir}/orgs.html`, html);
  console.log("  ✅ orgs.html");
}

function generateContributeHtml(dir: string, repos: Repo[]) {
  const gfiRepos = repos.filter(r => r.good_first_issues > 0).sort((a, b) => b.good_first_issues - a.good_first_issues);
  const hwRepos = repos.filter(r => r.help_wanted > 0).sort((a, b) => b.help_wanted - a.help_wanted);
  const freshRepos = repos.filter(r => r.recent_activity_days < 90 && (r.good_first_issues > 0 || r.help_wanted > 0)).sort((a, b) => a.recent_activity_days - b.recent_activity_days);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Find Contributions — OWASP Registry</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --bg: #0d1117; --bg-elevated: #161b22; --border: #30363d; --fg: #e6edf3; --fg-muted: #8b949e; --accent: #58a6ff; --success: #3fb950; --warning: #d29922; --card: #161b22; }
    body { font-family: 'Inter', sans-serif; background: var(--bg); color: var(--fg); line-height: 1.6; min-height: 100vh; }
    .container { max-width: 1000px; margin: 0 auto; padding: 2rem; }
    header { margin-bottom: 2rem; }
    h1 { font-size: 2rem; font-weight: 700; }
    .back { display: inline-block; margin-bottom: 1rem; color: var(--accent); text-decoration: none; font-size: 0.9rem; }
    .back:hover { text-decoration: underline; }
    .tabs { display: flex; gap: 0.5rem; margin-bottom: 1.5rem; border-bottom: 1px solid var(--border); }
    .tab { padding: 0.75rem 1.5rem; background: none; border: none; color: var(--fg-muted); font-family: inherit; font-size: 0.9rem; font-weight: 500; cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px; transition: all 0.2s; }
    .tab:hover { color: var(--fg); }
    .tab.active { color: var(--accent); border-bottom-color: var(--accent); }
    .tab-panel { display: none; }
    .tab-panel.active { display: block; animation: fadeIn 0.2s; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
    .repo-card { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 1.25rem; margin-bottom: 1rem; transition: border-color 0.2s; }
    .repo-card:hover { border-color: var(--accent); }
    .repo-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.75rem; }
    .repo-title { font-size: 1rem; font-weight: 600; }
    .repo-title a { color: var(--accent); text-decoration: none; font-family: 'JetBrains Mono', monospace; }
    .repo-title a:hover { text-decoration: underline; }
    .badges { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .badge { padding: 0.2rem 0.6rem; border-radius: 4px; font-size: 0.65rem; font-weight: 700; }
    .badge-gfi { background: rgba(63,185,80,0.2); color: var(--success); border: 1px solid var(--success); }
    .badge-hw { background: rgba(210,153,34,0.2); color: var(--warning); border: 1px solid var(--warning); }
    .badge-maturity { background: var(--bg); color: var(--fg-muted); border: 1px solid var(--border); }
    .repo-meta { display: flex; flex-wrap: wrap; gap: 1rem; margin-bottom: 0.75rem; font-size: 0.8rem; color: var(--fg-muted); }
    .repo-meta span { display: flex; align-items: center; gap: 0.35rem; }
    .repo-meta strong { color: var(--fg); font-family: 'JetBrains Mono', monospace; }
    .repo-desc { color: var(--fg-muted); font-size: 0.85rem; margin-bottom: 0.75rem; }
    .repo-topics { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-bottom: 0.75rem; }
    .topic { font-size: 0.65rem; padding: 0.15rem 0.5rem; background: var(--bg); border: 1px solid var(--border); border-radius: 3px; color: var(--fg-muted); }
    .repo-actions { display: flex; gap: 0.75rem; }
    .btn { padding: 0.5rem 1rem; border-radius: 6px; font-size: 0.8rem; font-weight: 500; text-decoration: none; transition: all 0.2s; }
    .btn-primary { background: var(--accent); color: var(--bg); }
    .btn-primary:hover { background: var(--accent-hover); }
    .btn-secondary { background: var(--bg-elevated); color: var(--fg); border: 1px solid var(--border); }
    .btn-secondary:hover { border-color: var(--accent); }
    .empty { text-align: center; padding: 3rem; color: var(--fg-muted); }
    footer { margin-top: 3rem; padding-top: 2rem; border-top: 1px solid var(--border); color: var(--fg-muted); font-size: 0.85rem; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <a href="index.html" class="back">← Back to Registry</a>
      <h1>Find Contributions</h1>
      <p style="color: var(--fg-muted); margin-top: 0.5rem;">Repositories actively welcoming new contributors</p>
    </header>

    <div class="tabs">
      <button class="tab active" data-tab="gfi">Good First Issues (${gfiRepos.length})</button>
      <button class="tab" data-tab="hw">Help Wanted (${hwRepos.length})</button>
      <button class="tab" data-tab="fresh">Recently Active (${freshRepos.length})</button>
    </div>

    <div id="gfi" class="tab-panel active">
      ${gfiRepos.length === 0 ? '<div class="empty">No repositories with "good first issue" labels found</div>' : gfiRepos.slice(0, 50).map(r => renderCard(r)).join('')}
    </div>
    <div id="hw" class="tab-panel">
      ${hwRepos.length === 0 ? '<div class="empty">No repositories with "help wanted" labels found</div>' : hwRepos.slice(0, 50).map(r => renderCard(r)).join('')}
    </div>
    <div id="fresh" class="tab-panel">
      ${freshRepos.length === 0 ? '<div class="empty">No recently active repositories with contribution labels</div>' : freshRepos.slice(0, 50).map(r => renderCard(r)).join('')}
    </div>

    <footer>
      <p>Data refreshed daily via GitHub Actions • <a href="https://github.com/akshad-exe/owasp-registry" target="_blank" rel="noopener" style="color: var(--accent);">Source</a></p>
    </footer>
  </div>

  <script>
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById(tab.dataset.tab).classList.add('active');
      });
    });

    function renderCard(r) {
      return \`
        <div class="repo-card">
          <div class="repo-header">
            <div class="repo-title"><a href="\${r.url}" target="_blank" rel="noopener">\${r.org}/\${r.repo}</a></div>
            <div class="badges">
              \${r.good_first_issues > 0 ? \`<span class="badge badge-gfi">\${r.good_first_issues} Good First Issues</span>\` : ''}
              \${r.help_wanted > 0 ? \`<span class="badge badge-hw">\${r.help_wanted} Help Wanted</span>\` : ''}
              <span class="badge badge-maturity">\${r.maturity}</span>
            </div>
          </div>
          <div class="repo-meta">
            <span>★ <strong>\${r.stars}</strong></span>
            <span>🍴 <strong>\${r.forks}</strong></span>
            <span>\${r.language || '—'}</span>
            <span>\${r.recent_activity_days < 999 ? \`🕒 \${r.recent_activity_days}d ago\` : '🕒 stale'}</span>
            <span>\${r.has_contributing ? '📝 CONTRIBUTING.md' : ''}</span>
          </div>
          <p class="repo-desc">\${r.description || 'No description'}</p>
          <div class="repo-topics">
            \${r.topics.slice(0, 6).map(t => \`<span class="topic">\${t}</span>\`).join('')}
          </div>
          <div class="repo-actions">
            <a href="\${r.url}" target="_blank" rel="noopener" class="btn btn-primary">View Repository</a>
            <a href="\${r.url}/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22" target="_blank" rel="noopener" class="btn btn-secondary">Good First Issues</a>
            <a href="\${r.url}/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22" target="_blank" rel="noopener" class="btn btn-secondary">Help Wanted</a>
          </div>
        </div>
      \`;
    }
  </script>
</body>
</html>`;

  writeFileSync(`${dir}/contribute.html`, html);
  console.log("  ✅ contribute.html");
}

function generateDataJs(dir: string, repos: Repo[], orgs: Org[]) {
  const data = {
    repos: repos.map(r => ({
      org: r.org,
      repo: r.repo,
      full_name: r.full_name,
      url: r.url,
      description: r.description,
      language: r.language,
      stars: r.stars,
      forks: r.forks,
      good_first_issues: r.good_first_issues,
      help_wanted: r.help_wanted,
      maturity: r.maturity,
      topics: r.topics,
      pushed_at: r.pushed_at,
      has_contributing: r.has_contributing,
    })),
    orgs: orgs.map(o => ({
      login: o.login,
      name: o.name,
      url: o.url,
      description: o.description,
      public_repos: o.public_repos,
      maturity: o.maturity,
    })),
    generated_at: new Date().toISOString(),
  };

  writeFileSync(`${dir}/data.js`, `const OWASP_REGISTRY_DATA = ${JSON.stringify(data)};`);
  console.log("  ✅ data.js");
}

function renderCard(r: Repo): string {
  return `
        <div class="repo-card">
          <div class="repo-header">
            <div class="repo-title"><a href="${r.url}" target="_blank" rel="noopener">${r.org}/${r.repo}</a></div>
            <div class="badges">
              ${r.good_first_issues > 0 ? `<span class="badge badge-gfi">${r.good_first_issues} Good First Issues</span>` : ''}
              ${r.help_wanted > 0 ? `<span class="badge badge-hw">${r.help_wanted} Help Wanted</span>` : ''}
              <span class="badge badge-maturity">${r.maturity}</span>
            </div>
          </div>
          <div class="repo-meta">
            <span>★ <strong>${r.stars}</strong></span>
            <span>🍴 <strong>${r.forks}</strong></span>
            <span>${r.language || '—'}</span>
            <span>${r.recent_activity_days < 999 ? `🕒 ${r.recent_activity_days}d ago` : '🕒 stale'}</span>
            <span>${r.has_contributing ? '📝 CONTRIBUTING.md' : ''}</span>
          </div>
          <p class="repo-desc">${r.description || 'No description'}</p>
          <div class="repo-topics">
            ${r.topics.slice(0, 6).map(t => `<span class="topic">${t}</span>`).join('')}
          </div>
          <div class="repo-actions">
            <a href="${r.url}" target="_blank" rel="noopener" class="btn btn-primary">View Repository</a>
            <a href="${r.url}/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22" target="_blank" rel="noopener" class="btn btn-secondary">Good First Issues</span>
            <a href="${r.url}/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22" target="_blank" rel="noopener" class="btn btn-secondary">Help Wanted</a>
          </div>
        </div>
  `;
}

main().catch(console.error);