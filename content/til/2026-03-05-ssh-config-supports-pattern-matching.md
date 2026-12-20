---
id: "til-007"
title: "SSH config supports pattern matching"
slug: "ssh-config-supports-pattern-matching"
date: 2026-03-05
display_date: "March 5, 2026"
tags:
  - "DevOps"
  - "Tools"
order: 7
format: text
---
In `~/.ssh/config`, the `Host` directive supports wildcards. `Host *.dev.company.com` applies settings to all dev servers. Combined with `Match` blocks for conditional config, you can handle complex SSH setups without per-host entries.
