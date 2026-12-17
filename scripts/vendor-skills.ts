// Copies third-party agent skills into the published plugin, so a consumer gets
// them with `npx skills add insolvia-ai/design-system` and the marketplace plugin
// rather than chasing four repositories of their own.
//
// `npm run skills:vendor` re-fetches every entry below from its default branch
// and replaces the vendored copy wholesale. Run it to take upstream changes;
// never edit a vendored skill by hand, because the next run overwrites it. The
// diff is the review: read it before bumping the plugin.
//
// WHY VENDOR AT ALL
//
// These skills set the craft bar — motion, spacing, type, taste — that the
// components here are held to. A consuming app builds its screens from these
// components, so it needs the same bar, and shipping it beside the component
// skills keeps one install and one version for both.
//
// WHAT THE COPY CHANGES
//
// Two things in the frontmatter, and in the body only `replaceInBody`:
//   - the description gains the `Consumer.` prefix every skill in the plugin
//     must open with (scripts/check-skills.ts);
//   - `metadata.upstream` records `owner/repo@sha`. check-skills reads it to
//     exempt the skill from the body-length limit (restructuring someone
//     else's skill into references/ would be a fork) and to require the
//     licence file this script copies beside it;
//   - `replaceInBody`, where set, swaps exact strings that cannot work once
//     the skill sits in this plugin (an upstream-specific install path). Each
//     must still be found, or the run fails rather than shipping it broken.
//
// Where these skills disagree with the package, `design-system-craft` (a
// skill of ours, not vendored) says which side wins.
//
// Every source is MIT or Apache-2.0; both permit redistribution with the
// licence attached, which is what LICENSE (and NOTICE, where one exists) is.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const SKILLS_DIR = join(REPO_ROOT, 'plugins/design-system/skills');

type Vendored = {
  name: string;
  repo: string;
  path: string;
  replaceInBody?: [from: string, to: string][];
};

const VENDORED: Vendored[] = [
  { name: 'emil-design-eng', repo: 'emilkowalski/skills', path: 'skills/emil-design-eng' },
  { name: 'animate', repo: 'emilkowalski/skills', path: 'skills/animate' },
  { name: 'animate-expo', repo: 'emilkowalski/skills', path: 'skills/animate-expo' },
  { name: 'review-animations', repo: 'emilkowalski/skills', path: 'skills/review-animations' },
  { name: 'impeccable', repo: 'pbakaus/impeccable', path: '.agents/skills/impeccable' },
  { name: 'design-taste-frontend', repo: 'Leonxlnx/taste-skill', path: 'skills/taste-skill' },
  {
    name: 'ui-ux-pro-max',
    repo: 'nextlevelbuilder/ui-ux-pro-max-skill',
    path: '.claude/skills/ui-ux-pro-max',
    // Upstream's path assumes its own repo layout; here the script sits beside
    // SKILL.md, and installed via the skills CLI there is no plugin root at all.
    replaceInBody: [
      [
        '"${CLAUDE_PLUGIN_ROOT}/.claude/skills/ui-ux-pro-max/scripts/search.py"',
        '"<this skill\'s directory>/scripts/search.py"',
      ],
    ],
  },
];

const LICENCE_FILES = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'NOTICE', 'NOTICE.md'];

function rewriteBody(content: string, skill: Vendored): string {
  let result = content;
  for (const [from, to] of skill.replaceInBody ?? []) {
    if (!result.includes(from)) {
      throw new Error(`${skill.name}: body no longer contains ${JSON.stringify(from)}`);
    }
    result = result.split(from).join(to);
  }
  return result;
}

function rewriteFrontmatter(content: string, name: string, upstream: string): string {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(content);
  if (!match) throw new Error(`${name}: SKILL.md has no frontmatter`);
  let frontmatter = match[1] ?? '';

  if (!/^name:[ \t]*(.*)$/m.test(frontmatter)) throw new Error(`${name}: no name`);
  frontmatter = frontmatter.replace(/^name:[ \t]*.*$/m, `name: ${name}`);

  // Plain, quoted and folded descriptions all take the prefix at the first
  // character of the prose itself.
  frontmatter = frontmatter.replace(
    /^description:([ \t]*(?:>-|>|\|-|\|)?[ \t]*\n?[ \t]*["']?)/m,
    (_, lead: string) => `description:${lead}Consumer. `,
  );

  if (/^metadata:[ \t]*$/m.test(frontmatter)) {
    frontmatter = frontmatter.replace(/^metadata:[ \t]*$/m, `metadata:\n  upstream: ${upstream}`);
  } else {
    frontmatter = `${frontmatter}\nmetadata:\n  upstream: ${upstream}`;
  }

  return `---\n${frontmatter}\n---\n${content.slice(match[0].length)}`;
}

const clones = new Map<string, { dir: string; sha: string }>();

function clone(repo: string): { dir: string; sha: string } {
  const cached = clones.get(repo);
  if (cached) return cached;
  const dir = mkdtempSync(join(tmpdir(), 'vendor-skill-'));
  execFileSync('git', ['clone', '--quiet', '--depth', '1', `https://github.com/${repo}.git`, dir]);
  const sha = execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const result = { dir, sha };
  clones.set(repo, result);
  return result;
}

try {
  for (const skill of VENDORED) {
    const { dir, sha } = clone(skill.repo);
    const source = join(dir, skill.path);
    if (!existsSync(join(source, 'SKILL.md'))) {
      throw new Error(`${skill.repo}/${skill.path}: no SKILL.md — did upstream move it?`);
    }

    const destination = join(SKILLS_DIR, skill.name);
    rmSync(destination, { recursive: true, force: true });
    cpSync(source, destination, { recursive: true });

    const licences = LICENCE_FILES.filter((file) => existsSync(join(dir, file)));
    if (licences.length === 0) throw new Error(`${skill.repo}: no licence file at the root`);
    for (const file of licences) cpSync(join(dir, file), join(destination, file));

    const skillFile = join(destination, 'SKILL.md');
    const upstream = `${skill.repo}@${sha}`;
    writeFileSync(
      skillFile,
      rewriteBody(rewriteFrontmatter(readFileSync(skillFile, 'utf8'), skill.name, upstream), skill),
    );
    console.log(`✓ ${skill.name} ← ${upstream}`);
  }
} finally {
  for (const { dir } of clones.values()) rmSync(dir, { recursive: true, force: true });
}
