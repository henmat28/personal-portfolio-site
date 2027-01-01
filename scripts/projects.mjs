import { readFile, readdir, stat } from 'node:fs/promises';

export const projectPhotoDirectory = 'assets/project-photos/';

const imagePath = /^assets\/(?:[\w-]+\/)*[\w-]+\.(?:avif|gif|jpe?g|png|webp)$/i;

function validateProject(project) {
  const { id, title, year, featured, label, summary, description, tags, links = [], photos, primaryPhoto } = project;
  if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id.length > 80) {
    throw new Error('The project needs a valid ID.');
  }

  for (const [name, value, max] of [['Title', title, 100], ['Short description', summary, 280], ['Detailed description', description, 8000]]) {
    if (typeof value !== 'string' || !value.trim() || value.length > max) {
      throw new Error(`${name} must contain 1–${max} characters.`);
    }
  }
  if (!Number.isInteger(year) || year < 1900 || year > 2100 || typeof featured !== 'boolean' || typeof label !== 'string' || label.length > 80) {
    throw new Error('Use a valid year, a featured setting, and an optional label of up to 80 characters.');
  }
  if (!Array.isArray(tags) || tags.length > 16 || tags.some(tag => typeof tag !== 'string' || !tag.trim() || tag.length > 40)) {
    throw new Error('Use up to 16 tags with 1–40 characters each.');
  }
  if (!Array.isArray(links) || links.some(link =>
    typeof link?.label !== 'string' || !link.label.trim() ||
    typeof link.href !== 'string' || !URL.canParse(link.href) || new URL(link.href).protocol !== 'https:')) {
    throw new Error('Project links need a label and an absolute HTTPS URL.');
  }
  if (!Array.isArray(photos) || photos.length > 16 || photos.some(photo =>
    !photo || typeof photo.src !== 'string' || !imagePath.test(photo.src) ||
    typeof photo.alt !== 'string' || !photo.alt.trim() || photo.alt.length > 300)) {
    throw new Error('Use up to 16 photos, each with alt text of 1–300 characters.');
  }
  if (photos.some(photo => photo.description !== undefined &&
    (typeof photo.description !== 'string' || photo.description.length > 2000))) {
    throw new Error('Photo descriptions can be up to 2,000 characters each.');
  }
  const sources = photos.map(photo => photo.src);
  if (new Set(sources).size !== sources.length || (sources.length ? !sources.includes(primaryPhoto) : primaryPhoto !== null)) {
    throw new Error('Use distinct photos and select one of them as the primary photo.');
  }
}

export async function readProjects(root) {
  const directory = new URL('assets/projects/', root);
  const entries = await readdir(directory, { withFileTypes: true });
  const files = entries.filter(entry => entry.isFile() && entry.name.endsWith('.json')).map(entry => entry.name).sort();

  const projects = await Promise.all(files.map(async file => {
    try {
      const data = JSON.parse(await readFile(new URL(file, directory), 'utf8'));
      const project = { label: '', ...data, id: file.slice(0, -'.json'.length) };
      validateProject(project);
      return project;
    } catch (error) {
      throw new Error(`assets/projects/${file}: ${error.message}`, { cause: error });
    }
  }));
  return projects.sort((first, second) => second.year - first.year);
}

export async function checkProjectPhotos(projects, root) {
  const sources = new Set(projects.flatMap(project => project.photos.map(photo => photo.src)));
  for (const source of sources) {
    const entry = await stat(new URL(source, root), { throwIfNoEntry: false });
    if (!entry?.isFile()) throw new Error(`Project photo is missing: ${source}`);
  }
  return sources;
}

const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = value => String(value).replace(/[&<>"']/g, character => escapes[character]);
const arrow = '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
const detailsUrl = id => `?project=${id}`;

function projectCard(project) {
  const { id, title, label, summary, photos, primaryPhoto } = project;
  const photo = photos.find(image => image.src === primaryPhoto);
  return `<li>
    <a class="project-link" href="${detailsUrl(id)}" data-project="${id}" aria-haspopup="dialog" aria-labelledby="project-title-${id}">
      <article class="project${photo ? '' : ' project-without-photo'}">
        <div class="project-copy">
          <h3 id="project-title-${id}">${escape(title)} ${arrow}</h3>
          <p>${escape(summary)}</p>
          ${label ? `<p class="project-type">${escape(label)}</p>` : ''}
        </div>
        ${photo ? `<div class="project-preview"><img src="${escape(photo.src)}" alt="${escape(photo.alt)}" loading="lazy" decoding="async"></div>` : ''}
      </article>
    </a>
  </li>`;
}

function archiveRow(project) {
  const { id, title, summary, year, tags } = project;
  return `<tr role="row">
    <td class="archive-year" role="cell"><time datetime="${year}">${year}</time></td>
    <th role="rowheader" scope="row">${escape(title)} <span>${escape(summary)}</span></th>
    <td class="archive-tools" role="cell">${escape(tags.join(', ')) || '—'}</td>
    <td class="archive-preview" role="cell"><a href="${detailsUrl(id)}" data-project="${id}" aria-haspopup="dialog" aria-label="View ${escape(title)} project details">View</a></td>
  </tr>`;
}

export function renderProjects(source, projects) {
  return source
    .replace('<!-- featured-projects -->', () => projects.filter(project => project.featured).map(projectCard).join('\n'))
    .replace('<!-- archive-projects -->', () => projects.map(archiveRow).join('\n'))
    .replace('<!-- project-data -->', () => JSON.stringify(projects).replaceAll('<', '\\u003c'));
}
