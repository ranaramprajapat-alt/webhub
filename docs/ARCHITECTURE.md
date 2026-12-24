# WebHub System Architecture

## Core Architectural Principle

WebHub acts as a project discovery layer and social showcase built on top of GitHub.

> **GitHub is the single source of truth for source code.**

### What GitHub Stores:
- Source code files & directories
- Commit history & branches
- Official README documentation
- Stars, forks, and primary repository languages

### What WebHub Stores:
- User accounts & OAuth references
- Project metadata (custom titles, descriptions, categories, tags, technologies)
- Social metrics (likes, bookmarks, views, comments)
- Sandboxed live deployment URLs & custom thumbnails
- Project analytics & moderation status

---

## Live Preview Sandbox Security

WebHub uses an isolated iframe mechanism to render live web applications:

```text
+-------------------------------------------------------------+
|                      WebHub Platform                        |
|                                                             |
|   Header Controls: [Desktop] [Tablet] [Mobile] [Fullscreen] |
|   +-----------------------------------------------------+   |
|   |  <iframe                                            |   |
|   |     src="https://user.github.io/project"            |   |
|   |     sandbox="allow-scripts allow-same-origin..."    |   |
|   |  />                                                 |   |
|   +-----------------------------------------------------+   |
+-------------------------------------------------------------+
```

Arbitrary repository source code is **never executed directly on the WebHub Node.js backend server**.

---

## Trending Ranking Score Calculation

```text
Score = (Views * 1.0) + (Likes * 5.0) + (Bookmarks * 3.0) + (Comments * 2.0) + RecencyBonus
```

Where `RecencyBonus = max(0, 100 - (days_since_created * 5))`.
