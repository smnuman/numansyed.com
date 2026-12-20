---
id: "til-005"
title: "jq can construct new JSON objects"
slug: "jq-can-construct-new-json-objects"
date: 2026-03-08
display_date: "March 8, 2026"
tags:
  - "Tools"
  - "Shell"
order: 5
format: text
---
Beyond filtering, `jq` can build entirely new JSON structures: `jq '{name: .user.login, stars: .stargazers_count}'`. Combined with `[.[] | ...]` for arrays, you can reshape any JSON API response into exactly the structure you need.
