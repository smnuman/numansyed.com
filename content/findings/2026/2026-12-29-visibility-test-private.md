---
title: "Visibility test (private), remove before merge"
date: 2026-12-29
slug: visibility-test-private
niche: Visibility Test
visibility: private
tags:
  - visibility-test
excerpt: "Test post for the private visibility flag. It must be removed before or at merge."
---

This is a test post for the `visibility: private` front matter flag. It exists only on the feature branch so the preview deploy can be checked, and it must be removed before or at merge.

A private post is built only on preview deploys. The live site build leaves it out of the generated data, the bundle, and every route.
