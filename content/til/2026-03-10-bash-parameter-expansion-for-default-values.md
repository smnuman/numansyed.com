---
id: "til-003"
title: "Bash parameter expansion for default values"
slug: "bash-parameter-expansion-for-default-values"
date: 2026-03-10
display_date: "March 10, 2026"
tags:
  - "Shell"
  - "DevOps"
order: 3
format: text
---
In bash, `${VAR:-default}` uses "default" if VAR is unset or empty. But `${VAR:=default}` also *assigns* the default to VAR. And `${VAR:?error message}` exits with the error if VAR is unset. Three patterns, three different use cases.
