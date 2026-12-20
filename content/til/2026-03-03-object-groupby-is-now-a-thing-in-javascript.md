---
id: "til-008"
title: "Object.groupBy() is now a thing in JavaScript"
slug: "object-groupby-is-now-a-thing-in-javascript"
date: 2026-03-03
display_date: "March 3, 2026"
tags:
  - "JavaScript"
  - "Web Dev"
order: 8
format: text
---
`Object.groupBy(items, item => item.category)` groups an array into an object keyed by the callback's return value. No more `reduce()` boilerplate for grouping. Available in Node 21+ and all modern browsers.
