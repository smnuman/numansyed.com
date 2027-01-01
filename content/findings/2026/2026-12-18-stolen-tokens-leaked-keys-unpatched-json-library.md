---
title: "Stolen tokens, leaked keys and an unpatched JSON library"
slug: "stolen-tokens-leaked-keys-unpatched-json-library"
date: 2026-12-18
niche: "AI & Tech"
tags:
  - "newsletter"
  - "security"
  - "devops"
excerpt: "FAUN.dev's DevSecOpsLinks issue of 16 December collects a Redis signing-key swap, a CI scanner that harvested credentials, unpatched orjson flaws, and PostHog's breach advice."
sources:
  - newsletter: "FAUN.dev (DevSecOpsLinks #559)"
    sender: "community@faun.dev"
    subject: "🐯 DevSecOpsLinks | Sony's A7 IV hides a backdoor unlocked by a 32-bit code"
    gmail_message_id: "1a28b530c505d936"
    gmail_thread_id: "1a28b530c505d936"
    date: "2026-12-18T22:43:25+00:00"
    type: "newsletter"
image: /images/findings/stolen-tokens-leaked-keys-unpatched-json-library/header.svg
imageDark: /images/findings/stolen-tokens-leaked-keys-unpatched-json-library/header-dark.svg
imageAlt: "Illustration of three open boxes labelled CI, Prompts and Logs, each holding a key that has been left where it should not be"
---

FAUN.dev's weekly DevSecOpsLinks, issue #559 dated 16 December 2026, opens by saying that several of the stories it picked "start with a stolen token or a leaked key." Reading through it, that theme holds up, and a few items are worth acting on.

## Redis swapped its package signing key

<figure class="float-right">
  <img class="themeLight" src="/images/findings/stolen-tokens-leaked-keys-unpatched-json-library/chain.svg" alt="Diagram in three steps: compromised GitHub tokens, then malicious GitHub Actions workflows planted in Redis repositories, then two days later Redis replaced its package signing key" width="640" height="900" loading="lazy" decoding="async" />
  <img class="themeDark" src="/images/findings/stolen-tokens-leaked-keys-unpatched-json-library/chain-dark.svg" alt="Diagram in three steps: compromised GitHub tokens, then malicious GitHub Actions workflows planted in Redis repositories, then two days later Redis replaced its package signing key" width="640" height="900" loading="lazy" decoding="async" />
  <figcaption>Compromised GitHub tokens led to planted workflows, and Redis replaced its signing key two days later.</figcaption>
</figure>

Redis replaced its package signing key on 16 December 2026, two days after an attacker used compromised GitHub tokens to plant malicious GitHub Actions workflows in its repositories. Redis says the attacker also took 8.4 MB of backups from 26 databases. The newsletter's note for users: anyone who installs from packages.redis.io must add the new key before the next update.

## CI workflows turned into a credential scanner

GitGuardian found an attacker running GitHub Actions workflows as an internet scanner. According to the newsletter, 937 repositories on 772 accounts carried a toolkit with exploits for 25 vulnerabilities. In 627 sampled runs, the scanner exploited CVE-2026-41940 1,167 times and collected 195,501 credentials. GitGuardian lists the repository names and workflow steps to search for, and urges revoking exposed secrets quickly.

## orjson has no fixed release yet

Trail of Bits and OpenAI each found flaws in orjson, a Python JSON library downloaded about eight million times a day, and both reached code execution in tests. Version 3.13.0 shipped in October 2026 without fixes, so no patched release exists. Trail of Bits advises moving to the standard json module or the jiter parser, with its meteorjson fork as a stop-gap. FAUN.dev's own advice at the top of the issue: if your Python services use orjson, start there.

## PostHog: never put a secret in a prompt

<figure class="float-left">
  <img class="themeLight" src="/images/findings/stolen-tokens-leaked-keys-unpatched-json-library/quote.svg" alt="Quote card: never put a secret in a prompt, an event or a trace" width="640" height="456" loading="lazy" decoding="async" />
  <img class="themeDark" src="/images/findings/stolen-tokens-leaked-keys-unpatched-json-library/quote-dark.svg" alt="Quote card: never put a secret in a prompt, an event or a trace" width="640" height="456" loading="lazy" decoding="async" />
  <figcaption>PostHog&#8217;s advice, as the newsletter reports it.</figcaption>
</figure>

An attacker chained several bugs to reach PostHog's internal systems between 6 and 8 December 2026. They took 329 third-party AI provider keys that had reached PostHog in plain text, in LLM traces, AI chats and SQL queries, and viewed the names and emails of 321 customers. PostHog's advice, as the newsletter reports it: never put a secret in a prompt, an event or a trace.

## Smaller items

Google Project Zero built ZForge, a synthesizer and fuzzer for zlib data, and turned it on Apple's own zlib. It found CVE-2026-28920, an inflate bug that leaked 3,870 bytes of another site's page into a web page in Safari through compressed WebSockets, even with Memory Integrity Enforcement on. Apple fixed it in iOS 26.5 and macOS 26.5.

The issue's headline story is a serial boot backdoor in the bootROM of the Sony Alpha 7 IV camera, described by David Buchanan (retr0id). Its auth code is only 32 bits, stored in plaintext and shared by every camera of the model, and the camera runs Linux 4.9, an end-of-life kernel, with no secure boot chain. Sony's bug policy excludes flaws that need hardware modification or direct device access.

## Tools worth a look

- poutine scans CI pipelines in GitHub Actions, GitLab CI/CD, Azure DevOps and Tekton for misconfigurations. With a read-level token it covers every repository of an organization, and `--fail-on-violation` exits non-zero when a finding turns up.
- Copacetic (copa) reads a scanner report such as Trivy's and adds the fixed packages to a container image as one new layer, without a rebuild. The existing layers keep their hashes, so caching survives.
- Deepfence SecretScanner unpacks an image or walks a host directory, matches the contents against about 140 secret types, and writes every finding to a JSON file.

## Why it matters

The common thread is that tokens and keys keep ending up where they should not: in CI, in prompts, in traces. A stolen GitHub token was enough to plant workflows in Redis's repositories, and plain-text keys in PostHog's logs were enough to expose 329 provider keys. For my own projects, the cheap checks are to keep secrets out of anything an AI tool or a log will store, and to rotate anything that may have leaked.

Source: FAUN.dev, DevSecOpsLinks #559, 16 December 2026.
