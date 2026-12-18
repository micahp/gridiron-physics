// Owner rule: no AI attribution in this repo's history or pull request text.
// Checks commit authors, committers and messages in a range, and optionally a
// pull request's title and description (PR_TEXT). Exits 1 with every finding.
//   node scripts/ci/check-no-ai-attribution.mjs <base> <head>
import { execFileSync } from 'node:child_process';

const AI = /claude|anthropic|openai|chatgpt|codex|copilot|cursor ?agent|gemini/i;
const LINE = [
  /^\s*co-authored-by:.*(claude|anthropic|openai|chatgpt|codex|copilot|cursor|gemini|noreply@anthropic)/im,
  /generated (with|by)\s*\[?(claude|codex|copilot|chatgpt|cursor|gemini)/i,
  /claude\.ai\/code/i,
  /🤖/,
];
const findings = [];
const check = (where, text) => { for (const re of LINE) if (re.test(text)) findings.push(`${where}: matches ${re}`); };

const [base, head = 'HEAD'] = process.argv.slice(2);
if (base) {
  const range = /^0+$/.test(base) ? head : `${base}..${head}`;
  const out = execFileSync('git', ['log', '--format=%H%x1f%an <%ae>%x1f%cn <%ce>%x1f%B%x1e', range], { encoding: 'utf8' });
  for (const rec of out.split('\x1e').map(s => s.trim()).filter(Boolean)) {
    const [sha, author, committer, body] = rec.split('\x1f');
    const id = sha.slice(0, 8);
    if (AI.test(author)) findings.push(`${id}: author ${author}`);
    // GitHub's own web-merge committer is not an agent.
    if (AI.test(committer)) findings.push(`${id}: committer ${committer}`);
    check(`${id} message`, body);
  }
}
if (process.env.PR_TEXT) check('pull request title/description', process.env.PR_TEXT);

if (findings.length) {
  console.error('AI attribution found (owner rule: none, ever):\n  ' + findings.join('\n  '));
  process.exit(1);
}
console.log('no AI attribution' + (base ? ` in ${base.slice(0, 8)}..${head}` : '') + (process.env.PR_TEXT ? ' or in the pull request text' : ''));
