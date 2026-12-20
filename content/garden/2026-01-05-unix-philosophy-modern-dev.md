---
title: "The Unix Philosophy in Modern Development"
slug: "unix-philosophy-modern-dev"
status: "evergreen"
created: "January 5, 2026"
last_updated: "March 10, 2026"
excerpt: "Do one thing well. How Unix principles shape better CLI tools, microservices, and composable systems."
tags:
  - "Systems"
  - "Philosophy"
  - "Architecture"
connections:
  - "shell-scripting-patterns"
  - "composable-architecture"
order: 1
format: html
---

      <p>The Unix philosophy — "do one thing and do it well" — is more relevant today than ever. Every time we reach for a monolithic framework, we trade composability for convenience.</p>

      <h2>The Core Tenets</h2>
      <ol>
        <li><strong>Make each program do one thing well.</strong> To do a new job, build afresh rather than complicating old programs by adding new features.</li>
        <li><strong>Expect the output of every program to become the input to another.</strong> Don't clutter output with extraneous information. Don't insist on interactive input.</li>
        <li><strong>Design and build software to be tried early.</strong> Don't hesitate to throw away the clumsy parts and rebuild them.</li>
      </ol>

      <h2>Modern Parallels</h2>
      <p>Microservices are Unix pipes at a network level. Each service does one thing. They communicate over well-defined interfaces (HTTP, gRPC, message queues). The composability is the same — you can swap, scale, or replace any service independently.</p>

      <p>CLI tools like <code>ripgrep</code>, <code>fd</code>, <code>jq</code>, and <code>fzf</code> embody this perfectly. Each is laser-focused. Together, they're more powerful than any IDE.</p>

      <h2>Where We Go Wrong</h2>
      <p>The temptation to build "platforms" instead of "tools" is the modern violation of Unix philosophy. When your CLI tool needs a config file, a plugin system, and a daemon — you've lost the plot.</p>
    