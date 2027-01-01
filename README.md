# Personal portfolio

## Editing projects locally

Each project has its own JSON file in [`assets/projects/`](assets/projects). Use the [`$add-portfolio-project` skill](.agents/skills/add-portfolio-project/SKILL.md) to add or update a project in Codex, or edit the JSON directly. The filenames are the project IDs used in detail links.

Set `featured` to `true` to show a project on the homepage. All projects appear in the archive. Add new images under `assets/project-photos/`, and use `primaryPhoto` to select the image used in the project list. Each photo can include its own `description` for the detail view.

## Local preview

Run `node scripts/build.mjs`, then serve the resulting site with `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist`. Rebuild and refresh the [portfolio preview](http://127.0.0.1:4173/) after editing a project.

## Build and deployment

Vercel builds and validates the site on pushes to `main`. Include new project JSON files and their images when you’re ready to deploy.
