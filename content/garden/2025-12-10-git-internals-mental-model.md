---
title: "A Mental Model for Git Internals"
slug: "git-internals-mental-model"
status: "evergreen"
created: "December 10, 2025"
last_updated: "February 28, 2026"
excerpt: "Git is a content-addressable filesystem with a VCS bolted on. Once you see it that way, everything clicks."
tags:
  - "Git"
  - "Mental Models"
  - "Tools"
connections: []
order: 4
format: html
---

      <p>Most people learn Git commands. Few learn Git's data model. The commands make no sense without the model.</p>

      <h2>The Three Objects</h2>
      <p>Git has exactly three object types:</p>
      <ul>
        <li><strong>Blob:</strong> File contents. No filename, no metadata. Just bytes + a SHA.</li>
        <li><strong>Tree:</strong> A directory listing. Maps names to blobs or other trees.</li>
        <li><strong>Commit:</strong> A snapshot. Points to a tree, plus parent commit(s), author, and message.</li>
      </ul>

      <p>That's it. Everything else — branches, tags, HEAD — is just a pointer to a commit.</p>

      <h2>Why This Matters</h2>
      <p>When you understand this, <code>git rebase</code> stops being scary. It's just creating new commit objects that point to the same trees. <code>git cherry-pick</code> is creating a new commit with the same diff. <code>git reset --hard</code> is moving a pointer.</p>

      <p>The reflog exists because Git never deletes objects immediately. Your "lost" work is almost always recoverable.</p>
    