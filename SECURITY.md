# Security

## Reporting a vulnerability

Report it privately, not in a public issue or PR: use the repository host's private report (on GitHub, the Security
tab's "Report a vulnerability"; on GitLab, a confidential issue). Say what is affected (the crate, the npm package or
the Swift package, and the version), how to reproduce it, and what it lets an attacker do.

A fix lands on `staging` and ships as a new release tag (see [docs/consume.md](docs/consume.md)).

## Supported versions

Only the latest release tag gets fixes; an app on an older tag upgrades.
