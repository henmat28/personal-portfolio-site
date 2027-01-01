---
name: add-portfolio-project
description: Add or update a project in Matthew Hendrix's portfolio. Use when the user provides a project name, descriptions, technologies, screenshots, or a primary image for the homepage, archive, or project detail popup.
---

# Add a portfolio project

1. Read `assets/projects/daymark.json` for the file shape. Create or edit one JSON file in `assets/projects/`. The lowercase hyphenated filename, without `.json`, is the project ID in detail links. Keep an existing project's filename when renaming its display title.
2. Fill in the title, year, `summary` for the project card, `description` for the detail view, and `tags` for the tech stack. Separate paragraphs with `\n\n` in JSON. Use the user's facts and supplied copy. Set `featured` to `true` for projects that belong under Selected projects. Every project appears in the archive. Set `label` only when context such as “Sample dashboard” is useful.
3. Store new, user-provided images in `assets/project-photos/<project-id>/` with descriptive filenames using letters, digits, hyphens, or underscores. Add each image to `photos` with its repository-relative `src`, useful `alt` text, and optional `description` displayed beside it. The detail view uses the array order. Set `primaryPhoto` to the exact `src` for the card image. For a project without photos, use `"photos": []` and `"primaryPhoto": null`.
4. Run `node scripts/build.mjs`. Check that the project appears in `dist/archive.html`, in `dist/index.html` if featured, and that its JSON and images are in `dist/assets/`. For a browser check, serve `dist/` as described in the repository README and open the card or `/archive.html?project=<project-id>`.

The build generates the project cards and archive rows. Use the JSON files for content updates. Push only when the user asks.
