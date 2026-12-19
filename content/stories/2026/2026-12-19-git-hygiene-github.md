---
title: "Git hygiene: what slips through on GitHub"
date: 2026-12-19
slug: git-hygiene-github
niche: AI & Tech
tags:
  - git
  - github
  - til
excerpt: TIL that clean-looking files are not enough. Attribution trailers, author metadata, hidden markers in PR descriptions, and leftover branches all need checking.
---

Over 18 and 19 December 2026 I went through my Git history closely, and TIL how much can slip into public commits and pull requests without changing a single line of code.

I now keep strict Git and publishing checks, based on the rules in `developerinlondon/agentkit` with a local check script that runs before anything goes out. The goal is simple: public commits, pull requests, issues, and written notes should stay clean, readable, and clearly authored by me.

When you only skim a diff, a repository can look spotless. Checking the raw Git log and GitHub API metadata told a different story. Four things turned up again and again:

- **Extra commit trailers on squash merges.** Even when a branch commit looked clean, GitHub squash merges could pull unwanted attribution trailers from commit messages straight into the default branch.
- **Unexpected author or committer fields on branches.** A commit can carry the right changes while quietly recording a different author or committer name and email in its header.
- **Hidden HTML comments and footers in pull request descriptions.** In the rendered GitHub view these are easy to miss or tune out, yet they sit right inside the raw pull request body and API payload.
- **Leftover merged branches.** Once a pull request lands, old topic branches hang around and keep stale commit metadata visible if they are never removed.

Once I saw the pattern, the cleanup followed the same four steps on every repository:

1. **Audit everything end to end.** Check each repository's commit log, raw commit headers, pull request bodies, open branches, and changed files instead of trusting the summary view.
2. **Clean pull request metadata.** Edit pull request descriptions to strip out hidden HTML comment markers and unwanted footers, leaving only the plain summary of the change.
3. **Rewrite a pushed tip commit cleanly.** When an unwanted trailer had already reached the tip of the branch, rewrite that commit message while verifying that the Git tree SHA stayed identical. That way the repository files did not change by a single byte, and only the commit metadata was fixed.
4. **Delete merged branches.** Remove every branch that had already been merged so old metadata and clutter do not linger.

The main lesson from these two days is to treat Git metadata with the same care as the code itself. A change can look right in the diff and still publish details you never meant to leave in your history.
