---
title: "LLMs find bugs faster than people fix them, and other notes from FAUN.dev"
slug: "llms-find-bugs-faster-than-people-fix-them"
date: 2026-12-18
niche: "AI & Tech"
tags:
  - "newsletter"
  - "software engineering"
  - "ai coding agents"
  - "developer tools"
excerpt: "FAUN.dev's SoftwareEngineeringLinks issue of 16 December covers why AI bug finders don't close the gap on fixes, nine rules for running coding agents in a loop, and a handful of small developer tools."
sources:
  - newsletter: "FAUN.dev (SoftwareEngineeringLinks #559)"
    sender: "community@faun.dev"
    subject: "🐻 SoftwareEngineeringLinks | GitHub Sponsors paid out $60 of a $1,000 donation"
    gmail_message_id: "1a28b40cde03f87b"
    gmail_thread_id: "1a28b40cde03f87b"
    date: "2026-12-18T22:23:29+00:00"
    type: "newsletter"
image: /images/findings/llms-find-bugs-faster-than-people-fix-them/header.svg
imageDark: /images/findings/llms-find-bugs-faster-than-people-fix-them/header-dark.svg
imageAlt: "Illustration with two panels: on the left, proving a bug with one failing test, marked quick; on the right, trusting a fix that must be right in every case, shown as a checklist of ticks"
---

FAUN.dev's SoftwareEngineeringLinks, issue #559 dated 16 December 2026, says much of its week "is about trusting machines with code." Two pieces stood out to me: one on AI bug reports in PostgreSQL, and one on keeping coding agents from running in circles.

## Finding a bug is easier than fixing it

Robert Haas, a PostgreSQL committer, asks why LLMs cannot simply fix the PostgreSQL bugs they now find faster than people can. As FAUN.dev summarizes it, proving a bug takes one failing test, while a fix must be right in every case and argued for. A model reviewing a model's patch, he says, amounts to asking Claude whether Claude did a good job.

That matches what I see with coding agents. Getting a failing case is quick. Deciding whether the proposed fix is safe everywhere is still the slow part, and handing that check to another model does not settle it.

## Nine rules for agents in a loop

<figure class="float-right">
  <img class="themeLight" src="/images/findings/llms-find-bugs-faster-than-people-fix-them/loop.svg" alt="Diagram of agents in a loop: agents change code, a person reviews it, an arrow loops back, and the loop ends with stop triggers and a kill switch" width="640" height="760" loading="lazy" decoding="async" />
  <img class="themeDark" src="/images/findings/llms-find-bugs-faster-than-people-fix-them/loop-dark.svg" alt="Diagram of agents in a loop: agents change code, a person reviews it, an arrow loops back, and the loop ends with stop triggers and a kill switch" width="640" height="760" loading="lazy" decoding="async" />
  <figcaption>Jon Williams lists nine principles for running agents in a loop, ending with stop triggers and a kill switch.</figcaption>
</figure>

Jon Williams lists nine principles for running AI coding agents in a loop, ending with stop triggers and a kill switch, drawn from work at Pyn. The post includes a throughput formula that shows why the automerge share matters: 10 manual reviews a day yield 20 merged pull requests at 50% automerge and 100 at 90%. The team also cut CI to ninety seconds.

<figure class="float-left">
  <img class="themeLight" src="/images/findings/llms-find-bugs-faster-than-people-fix-them/chart.svg" alt="Bar chart: 10 manual reviews a day yield 20 merged pull requests at 50 percent automerge and 100 at 90 percent automerge" width="640" height="760" loading="lazy" decoding="async" />
  <img class="themeDark" src="/images/findings/llms-find-bugs-faster-than-people-fix-them/chart-dark.svg" alt="Bar chart: 10 manual reviews a day yield 20 merged pull requests at 50 percent automerge and 100 at 90 percent automerge" width="640" height="760" loading="lazy" decoding="async" />
  <figcaption>With 10 manual reviews a day, a higher automerge share means more merged pull requests.</figcaption>
</figure>

The numbers make the point that review capacity, not generation, sets the pace. If most changes still need a person to look at them, faster agents mostly add to the review queue.

## A migration playbook reused at Meta

Meta engineers moved ads-ranking streaming pipelines from ZippyDB, a remote key-value store, to local RocksDB state, reusing the playbook of an earlier migration. Each job runs in shadow, then reverse shadow, then cleanup, and moves on only after its checks stay clean for several days in a row. The post details the event-time cutover and the rollback.

## Keeping a desktop out of swap

Xe Iaso's blog shows how to stop Google Chrome and VS Code from dragging a Linux desktop into swap. Each app starts through systemd-run inside its own slice with hard memory and CPU limits, such as `MemoryMax=16G` and no swap at all. Past the limit, the kernel's OOM killer ends the process instead of letting the whole machine thrash.

## Small tools from the same issue

- Worktrunk addresses Git worktrees by branch name, so `wt switch -c -x claude feat` creates the worktree and starts Claude Code in it. Hooks run commands on create and merge, and one command handles squash, rebase, merge and cleanup.
- Watchexec watches a path and runs a command whenever files change, with `-r` to restart a server instead. It reads .gitignore and needs no language runtime on Linux, macOS or Windows.
- qsv puts CSV commands for counting, joining, frequency tables, schema inference and sampling into one binary. Indexing a 15 GB, 28-million-row dataset takes 14 seconds, after which count, sample and slice answer instantly.
- Regex Vis draws a regular expression as a diagram, and editing the diagram edits the expression.

## A donation that shrank

The issue's headline is about money rather than code. An organization donated $1,000 through GitHub Sponsors to a free map project with 219 million monthly visitors, and $60 arrived. A quick hit in the same issue is titled "GitHub Sponsors took a $1,000 fee on a $1,000 donation." The email gives no more detail than that.

## Why it matters

The useful split in this issue is between generating code and trusting it. Models can produce bug reports and patches quickly, but someone still has to argue that a fix is right, and the loop-engineering numbers show review is the limit. Stop triggers, a kill switch and a clear review budget are the practical parts I would take from it.

Source: FAUN.dev, SoftwareEngineeringLinks #559, 16 December 2026.
