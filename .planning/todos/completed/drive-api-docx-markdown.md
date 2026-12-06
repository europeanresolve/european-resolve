---
title: Confirm or add a docx-to-Markdown endpoint in mailbox-org-drive-rest-api
date: 2026-12-05
priority: high
completed: 2026-12-06
status: completed
---

Activity bodies for the `/work` feed are `.docx` files on Drive, to be rendered as HTML on the site. This repo has no docx or Markdown conversion, so the storage API must serve the document as Markdown. Check whether that endpoint exists there; if not, plan it in that repo before the activities-source phase here.

Context: `.planning/notes/work-feed-architecture.md`
