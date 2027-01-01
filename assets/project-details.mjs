const dialog = document.createElement('dialog');
dialog.className = 'project-dialog';
dialog.setAttribute('aria-labelledby', 'project-detail-title');
dialog.innerHTML = `
  <header class="project-detail-header">
    <h2 id="project-detail-title">Project details</h2>
    <form method="dialog">
      <button class="project-detail-close" type="submit" aria-label="Close project details" autofocus>
        <svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8"/></svg>
      </button>
    </form>
  </header>
  <div class="project-detail-body">
    <p class="project-detail-status" role="status"></p>
    <div class="project-detail-content" hidden>
      <p class="project-detail-summary"></p>
      <div class="project-detail-description"></div>
      <div class="project-detail-tools" hidden>
        <h3>Built with</h3>
        <ul class="skill-tags"></ul>
      </div>
      <section class="project-gallery" aria-label="Project photos" hidden></section>
    </div>
  </div>`;
document.body.append(dialog);

const heading = dialog.querySelector('h2');
const status = dialog.querySelector('.project-detail-status');
const content = dialog.querySelector('.project-detail-content');
const summary = dialog.querySelector('.project-detail-summary');
const gallery = dialog.querySelector('.project-gallery');
const description = dialog.querySelector('.project-detail-description');
const tools = dialog.querySelector('.project-detail-tools');
const tags = tools.querySelector('ul');

let opener;
let requestNumber = 0;

async function loadProject(id) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id.length > 80) return null;
  const response = await fetch(new URL(`projects/${id}.json`, import.meta.url));
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('The project could not be loaded.');
  return response.json();
}

function paragraphs(text) {
  return text.trim().split(/\n\s*\n/).map(part => {
    const paragraph = document.createElement('p');
    paragraph.textContent = part;
    return paragraph;
  });
}

function renderGallery(photos) {
  gallery.hidden = !photos.length;
  gallery.replaceChildren(...photos.map((photo, index) => {
    const figure = document.createElement('figure');
    const image = document.createElement('img');
    image.className = 'project-gallery-photo';
    image.src = photo.src;
    image.alt = photo.alt;
    image.loading = index === 0 ? 'eager' : 'lazy';
    image.decoding = 'async';
    figure.append(image);

    if (photo.description?.trim()) {
      const caption = document.createElement('figcaption');
      caption.append(...paragraphs(photo.description));
      figure.append(caption);
    }
    return figure;
  }));
}

async function openProject(id, trigger) {
  const currentRequest = ++requestNumber;
  opener = trigger;
  heading.textContent = 'Project details';
  content.hidden = true;
  status.hidden = false;
  status.textContent = 'Loading project…';
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;

  try {
    const project = await loadProject(id);
    if (currentRequest !== requestNumber || !dialog.open) return;
    if (!project) {
      status.textContent = 'This project could not be found.';
      return;
    }

    heading.textContent = project.title;
    summary.textContent = project.summary;
    description.replaceChildren(...paragraphs(project.description));
    tags.replaceChildren(...project.tags.map(text => {
      const tag = document.createElement('li');
      tag.textContent = text;
      return tag;
    }));
    tools.hidden = !project.tags.length;
    renderGallery(project.photos);
    status.hidden = true;
    content.hidden = false;
  } catch {
    if (currentRequest === requestNumber && dialog.open) {
      status.textContent = 'Project details could not be loaded. Close this window and try again.';
    }
  }
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[data-project]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openProject(link.dataset.project, link);
});

let backdropPress = false;
dialog.addEventListener('pointerdown', event => { backdropPress = event.target === dialog; });
dialog.addEventListener('click', event => {
  if (backdropPress && event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => {
  requestNumber++;
  opener?.focus({ preventScroll: true });
  const url = new URL(location.href);
  if (url.searchParams.has('project')) {
    url.searchParams.delete('project');
    history.replaceState(history.state, '', url);
  }
});

const requestedProject = new URLSearchParams(location.search).get('project');
if (requestedProject) openProject(requestedProject);
