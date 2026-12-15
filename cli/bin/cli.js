#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import enquirer from 'enquirer';
import os from 'node:os';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { delimiter, isAbsolute, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalog, resolvePluginNames } from '../lib/catalog.js';
import { fetchExternal, loadPluginDir } from '../lib/external.js';
import { installGaps } from '../lib/gaps.js';
import { pickMany } from '../lib/prompt.js';
import { enabledPlugins } from '../lib/claude-settings.js';
import { EDITORS, statePath } from '../lib/targets.js';
import { installPlugins, removePlugins } from '../lib/install.js';
import { mergeProjectMcp } from '../lib/mcp.js';
import { readJsonFile } from '../lib/json.js';
import { checkPlugin, mergeSettingsEnv } from '../lib/doctor.js';
import { findLegacyBlocks, removeLegacyBlock } from '../lib/legacy.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
// DEV_NEEDS_HOME overrides the home directory (used for tests/smoke runs only).
const makeCtx = () => ({ home: process.env.DEV_NEEDS_HOME || os.homedir(), cwd: process.cwd() });

function which(cmd) {
  if (!cmd) return null;
  if (isAbsolute(cmd) || /[\\/]/.test(cmd)) return existsSync(cmd) ? cmd : null;
  const exts = process.platform === 'win32'
    ? ['', ...(process.env.PATHEXT || '.COM;.EXE;.BAT;.CMD').split(';')]
    : [''];
  for (const dir of (process.env.PATH || '').split(delimiter)) {
    if (!dir) continue;
    for (const ext of exts) {
      const full = join(dir, cmd + ext);
      if (existsSync(full)) return full;
    }
  }
  return null;
}

function parseScope(opts) {
  const scope = opts.scope ?? 'local';
  if (scope !== 'local' && scope !== 'global') fail(`--scope must be "local" or "global", got "${scope}"`);
  return scope;
}

function fail(msg) {
  console.error(chalk.red(msg));
  process.exit(1);
}

function needTty(hint) {
  if (!process.stdin.isTTY) fail(`No interactive terminal: ${hint}`);
}

async function confirm(message, hint) {
  needTty(hint);
  return new enquirer.Confirm({ name: 'c', message }).run();
}

function settingsEnv(cwd) {
  const docs = [];
  for (const f of ['settings.json', 'settings.local.json']) {
    const p = join(cwd, '.claude', f);
    if (!existsSync(p)) continue;
    try {
      docs.push(readJsonFile(p));
    } catch (e) {
      console.warn(chalk.yellow(`warning: ignoring ${p}: ${e.message}`));
    }
  }
  return docs;
}

async function pick(message, choices, hint) {
  needTty(hint);
  return pickMany(message, choices);
}

const program = new Command();
program.name('dev-needs').description('Install dev-needs plugins and skills').version(pkg.version);

program.command('list').description('List plugins, skills and MCP servers').action(() => {
  for (const p of loadCatalog(ROOT)) {
    console.log(`${chalk.bold(p.name)}@${p.version}  ${p.description}`);
    if (p.external) {
      console.log(`  external: ${p.external.url.replace(/\.git$/, '')}${p.external.path ? `/${p.external.path}` : ''} @ ${p.external.sha.slice(0, 7)} (skills fetched on install)`);
      continue;
    }
    for (const s of p.skills) console.log(`  skill: ${s.name}`);
    for (const a of p.agents ?? []) console.log(`  agent: ${a}`);
    for (const m of Object.keys(p.mcpServers ?? {})) console.log(`  mcp:   ${m}`);
    for (const h of p.hooks ?? []) console.log(`  hook:  ${h}`);
  }
});

program
  .command('install [plugins...]')
  .description('Install plugin skills into editors ("all" installs every plugin)')
  .option('--editors <ids>', `comma-separated: ${EDITORS.join(',')}`)
  .option('--scope <scope>', 'local or global', 'local')
  .option('--mcp', 'merge MCP servers into ./.mcp.json (local scope only)')
  .option('--force', 'replace existing skill folders not installed by dev-needs')
  .option('--dry-run', 'show what would happen, write nothing')
  .action(async (names, opts) => {
    try {
      const scope = parseScope(opts);
      if (opts.mcp && scope !== 'local') fail('--mcp works only with --scope local');
      const catalog = loadCatalog(ROOT);
      if (names.length === 0) names = await pick('Select plugins', catalog.map((p) => p.name), 'pass plugin names, e.g. "dev-needs install dev-core --editors claude-code"');
      names = resolvePluginNames(names, catalog);
      let editors = opts.editors ? opts.editors.split(',').map((s) => s.trim()).filter(Boolean) : [];
      if (editors.length === 0) editors = await pick('Select editors', EDITORS, 'pass --editors <ids>');
      const badEd = editors.filter((e) => !EDITORS.includes(e));
      if (badEd.length) fail(`Unknown editor(s): ${badEd.join(', ')}. Valid: ${EDITORS.join(', ')}`);
      if (names.length === 0 || editors.length === 0) fail('Nothing selected.');
      const ctx = makeCtx();
      // Plugins already enabled in Claude Code provide their skills there; copy them for the other editors only.
      const enabled = enabledPlugins(scope, ctx);
      const others = editors.filter((e) => e !== 'claude-code');
      const skipClaude = (p) => editors.includes('claude-code') && enabled.has(p.name);
      // External plugins live in other repos: fetch the pinned commit into a temp folder first.
      const work = catalog.some((p) => p.external && names.includes(p.name) && !(skipClaude(p) && others.length === 0)) ? mkdtempSync(join(os.tmpdir(), 'dev-needs-')) : null;
      try {
        const chosen = catalog.filter((p) => names.includes(p.name)).map((p) => {
          if (!p.external) return p;
          if (skipClaude(p) && others.length === 0) return p; // nothing to copy, no need to fetch
          console.log(`fetching ${p.name} from ${p.external.url} @ ${p.external.sha.slice(0, 7)}`);
          return loadPluginDir(fetchExternal(p, { workDir: work }), p.name);
        });
        // validate .mcp.json before touching any skills (throws if invalid)
        if (opts.mcp) mergeProjectMcp(chosen, { cwd: ctx.cwd, dryRun: true });
        const already = chosen.filter(skipClaude);
        const rest = chosen.filter((p) => !already.includes(p));
        const installOpts = { scope, ctx, dryRun: !!opts.dryRun, force: !!opts.force };
        const rows = [
          ...installPlugins(rest, { editors, ...installOpts }),
          ...(others.length && already.length ? installPlugins(already, { editors: others, ...installOpts }) : []),
        ];
        if (already.length) {
          console.log(`note: already enabled as Claude Code plugins in this ${scope === 'global' ? 'user profile' : 'project'}: ${already.map((p) => p.name).join(', ')}; their skills were not copied for claude-code (they would appear twice)`);
        }
        for (const r of rows) console.log(`${r.status.padEnd(9)} ${r.plugin}  ${r.editor}  ${r.dest}${r.reason ? `  (${r.reason})` : ''}`);
        if (opts.mcp) {
          const m = mergeProjectMcp(chosen, { cwd: ctx.cwd, dryRun: !!opts.dryRun });
          console.log(`mcp: ${m.path}  added: ${m.added.join(', ') || '-'}  skipped: ${m.skipped.join(', ') || '-'}`);
        }
        for (const w of installGaps(chosen, { editors, mcp: !!opts.mcp, enabled })) console.log(chalk.yellow(`warning: ${w}`));
        if (opts.dryRun) console.log(chalk.yellow('dry run: nothing written'));
      } finally {
        if (work) rmSync(work, { recursive: true, force: true });
      }
    } catch (e) {
      fail(e.message);
    }
  });

program
  .command('remove [plugins...]')
  .description('Remove installed plugins ("all" removes everything the installer recorded)')
  .option('--scope <scope>', 'local or global', 'local')
  .option('--yes', 'skip confirmation')
  .action(async (names, opts) => {
    try {
      const scope = parseScope(opts);
      const ctx = makeCtx();
      let target = names;
      if (names.length === 0) {
        const sp = statePath(scope, ctx);
        if (!existsSync(sp)) return console.log(`Nothing installed (${scope})`);
        target = await pick('Select plugins to remove', Object.keys(readJsonFile(sp).plugins ?? {}), 'pass plugin names');
        if (target.length === 0) return console.log('Nothing selected.');
      }
      if (!opts.yes) {
        const ok = await confirm(`Remove ${target.join(', ')} (${scope})?`, 'pass --yes');
        if (!ok) return console.log('Cancelled.');
      }
      const removed = removePlugins(target.some((n) => n.toLowerCase() === 'all') ? 'all' : target, { scope, ctx });
      for (const p of removed) console.log(`removed ${p}`);
      if (removed.length === 0) console.log('Nothing removed.');
    } catch (e) {
      fail(e.message);
    }
  });

program
  .command('status')
  .description('Show installed plugins')
  .option('--scope <scope>', 'local or global', 'local')
  .action((opts) => {
    try {
      const scope = parseScope(opts);
      const sp = statePath(scope, makeCtx());
      const plugins = existsSync(sp) ? readJsonFile(sp).plugins ?? {} : {};
      const names = Object.keys(plugins);
      if (names.length === 0) return console.log(`Nothing installed (${scope})`);
      for (const n of names) {
        const e = plugins[n];
        console.log(`${chalk.bold(n)}@${e.version}  editors: ${(e.editors ?? []).join(', ')}  paths: ${(e.paths ?? []).length}`);
      }
    } catch (e) {
      fail(e.message);
    }
  });

program
  .command('doctor <plugin>')
  .description('Check prerequisites for a plugin')
  .action((name) => {
    try {
      const plugin = loadCatalog(ROOT).find((p) => p.name === name);
      if (!plugin) fail(`Unknown plugin: ${name}. Run "dev-needs list".`);
      const env = mergeSettingsEnv(process.env, ...settingsEnv(process.cwd()));
      const results = checkPlugin(plugin, { env, which });
      for (const r of results) {
        console.log(r.ok ? chalk.green(`ok    ${r.check}`) : chalk.red(`FAIL  ${r.check}`));
        if (!r.ok && r.fix) console.log(`      fix: ${r.fix}`);
      }
      if (results.some((r) => !r.ok)) process.exit(1);
    } catch (e) {
      fail(e.message);
    }
  });

program
  .command('cleanup-legacy')
  .description('Remove the legacy <!-- ms-skills --> block from ~/.claude/CLAUDE.md')
  .option('--yes', 'skip confirmation')
  .action(async (opts) => {
    try {
      const file = join(makeCtx().home, '.claude', 'CLAUDE.md');
      if (!existsSync(file)) return console.log(`${file} not found; nothing to do.`);
      const text = readFileSync(file, 'utf8');
      const { text: next, removed } = removeLegacyBlock(text);
      if (!removed) return console.log('No legacy block found.');
      for (const b of findLegacyBlocks(text)) console.log(chalk.red(b.replace(/\r/g, '').replace(/^/gm, '- ')));
      if (!opts.yes) {
        const ok = await confirm(`Remove the block(s) above from ${file}?`, 'pass --yes');
        if (!ok) return console.log('Cancelled.');
      }
      writeFileSync(file, next);
      console.log(`Updated ${file}`);
    } catch (e) {
      fail(e.message);
    }
  });

await program.parseAsync(process.argv);
