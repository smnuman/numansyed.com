---
title: "Composable Architecture"
slug: "composable-architecture"
status: "seedling"
created: "March 1, 2026"
last_updated: "March 1, 2026"
excerpt: "Early thoughts on building systems from interchangeable, independently deployable parts."
tags:
  - "Architecture"
  - "Systems"
  - "Design"
connections:
  - "unix-philosophy-modern-dev"
order: 3
format: html
---

      <p>This is an early-stage idea I'm exploring. The question: can we design entire systems the way Unix designs tools?</p>

      <h2>What I'm Thinking About</h2>
      <ul>
        <li>How do you define the "pipe" between services? REST is too loose, gRPC is too rigid.</li>
        <li>What's the equivalent of stdout/stderr for microservices? Structured logging? Event streams?</li>
        <li>Can you compose services declaratively the way you compose shell commands?</li>
      </ul>

      <p>More to come as I read and experiment.</p>
    