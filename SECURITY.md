# Security

## Reporting a vulnerability

If you believe you have found a security issue in Linepop, please open a [GitHub Security Advisory](https://github.com/radhakishan404/linepop/security/advisories/new) or email the maintainer via their GitHub profile. Do not open a public issue for sensitive reports.

## Scope

Linepop is a **client-only** static app. There is no Linepop-hosted backend or API key in this repository. Risks are primarily:

- Supply-chain dependencies (npm packages, Hugging Face model CDN)
- Malicious video files processed locally in the user's browser
- Misconfigured hosting (missing COOP/COEP) affecting wasm behavior, not traditional server RCE

## Secrets

Do not commit API keys, tokens, or `.env` files. The core app does not require them.
