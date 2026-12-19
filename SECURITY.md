# Security Policy

## Supported Versions

Only the latest release on the `main` branch (and its active deployments at `gen-lang-client-0106820800.web.app` / `world.izzianity27.org`) receives security updates.

| Version | Supported |
| ------- | --------- |
| `main` (latest) | Yes |
| Older commits | No |

## Reporting a Vulnerability

Please do **not** open a public GitHub issue for security vulnerabilities.

Instead, report suspected vulnerabilities privately via **GitHub Security Advisories** (`Security` tab → `Report a vulnerability`) on [`2298741867/iz-world-webapp`](https://github.com/2298741867/iz-world-webapp/security).

Include:
- A clear description of the issue and affected component or URL.
- Steps to reproduce or a minimal proof of concept.
- Potential impact (e.g., XSS, auth bypass, secret exposure, dependency advisory).

We aim to acknowledge reports promptly and ship fixes directly to `main` with automated CodeQL and Vitest verification.
