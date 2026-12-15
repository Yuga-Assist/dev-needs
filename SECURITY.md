# Security policy

## Reporting a vulnerability

Please **don't open a public issue** for a security problem. Report it privately to the maintainers listed in [`.github/CODEOWNERS`](.github/CODEOWNERS): contact them through their GitHub profile or your organisation's usual security channel. If this repository has GitHub's private vulnerability reporting enabled, use **Security → Report a vulnerability**.

Include what you found, the steps to reproduce it, and the plugin and version affected.

## What is in scope

- The `npx` installer under `cli/`: it copies skill folders, merges MCP server entries into `./.mcp.json`, and fetches pinned external plugins with git. It must never write outside the folders it records, execute fetched code, or follow an unpinned source.
- The SQL guard hook in `plugins/oracle-db` and `plugins/postgres`. It is a guard against accidents, **not a security boundary**: a function called from a `SELECT` can still write. Bypasses are welcome reports, but the supported protection is a read-only database user.
- MCP server configurations: they must never contain credentials.

## Supported versions

Only the latest release.
