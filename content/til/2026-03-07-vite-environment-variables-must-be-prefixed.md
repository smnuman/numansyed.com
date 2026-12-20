---
id: "til-006"
title: "Vite environment variables must be prefixed"
slug: "vite-environment-variables-must-be-prefixed"
date: 2026-03-07
display_date: "March 7, 2026"
tags:
  - "Vite"
  - "Web Dev"
order: 6
format: text
---
Vite only exposes environment variables prefixed with `VITE_` to client-side code. Variables without the prefix are available in `vite.config.js` via `process.env` but won't be bundled into the client build. This is a security feature to prevent accidental secret exposure.
