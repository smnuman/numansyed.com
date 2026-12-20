---
id: "til-004"
title: "React strict mode double-renders on purpose"
slug: "react-strict-mode-double-renders-on-purpose"
date: 2026-03-09
display_date: "March 9, 2026"
tags:
  - "React"
  - "Web Dev"
order: 4
format: text
---
React's StrictMode intentionally double-invokes functions like component bodies, initializers, and updaters during development. This helps find impure renders and side effects. It only happens in dev mode — production builds render once.
