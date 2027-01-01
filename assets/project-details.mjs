const projects = JSON.parse(document.getElementById('project-data').textContent);
const closeIcon = '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8"/></svg>';
const dialog = document.createElement('dialog');
dialog.className = 'project-dialog';
dialog.setAttribute('aria-labelledby', 'project-detail-title');
dialog.innerHTML = `
  <header class="project-detail-header">
    <h2 id="project-detail-title">Project details</h2>
    <form method="dialog">
      <button class="project-detail-close" type="submit" aria-label="Close project details" autofocus>
        ${closeIcon}
      </button>
    </form>
  </header>
  <div class="project-detail-body">
    <p class="project-detail-status" role="status"></p>
    <div class="project-detail-content" hidden>
      <p class="project-detail-summary"></p>
      <div class="project-detail-description"></div>
      <ul class="project-detail-links" aria-label="Project links" hidden></ul>
      <div class="project-detail-tools" hidden>
        <h3>Built with</h3>
        <ul class="skill-tags"></ul>
      </div>
      <section class="project-gallery" aria-label="Project photos" hidden></section>
    </div>
  </div>`;
const imageDialog = document.createElement('dialog');
imageDialog.className = 'project-image-dialog';
imageDialog.setAttribute('aria-label', 'Enlarged project image');
imageDialog.innerHTML = `
  <form method="dialog">
    <button class="project-detail-close" type="submit" aria-label="Close enlarged image" autofocus>${closeIcon}</button>
  </form>
  <img class="project-gallery-photo" alt="">`;
document.body.append(dialog, imageDialog);

const heading = dialog.querySelector('h2');
const status = dialog.querySelector('.project-detail-status');
const content = dialog.querySelector('.project-detail-content');
const summary = dialog.querySelector('.project-detail-summary');
const gallery = dialog.querySelector('.project-gallery');
const description = dialog.querySelector('.project-detail-description');
const links = dialog.querySelector('.project-detail-links');
const tools = dialog.querySelector('.project-detail-tools');
const tags = tools.querySelector('ul');
const enlargedImage = imageDialog.querySelector('img');

let opener;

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
    const button = document.createElement('button');
    button.className = 'project-photo-button';
    button.type = 'button';
    button.setAttribute('aria-label', `Enlarge image: ${photo.alt}`);
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => {
      enlargedImage.src = photo.src;
      enlargedImage.alt = photo.alt;
      imageDialog.showModal();
    });
    button.append(image);
    figure.append(button);

    if (photo.description?.trim()) {
      const caption = document.createElement('figcaption');
      caption.append(...paragraphs(photo.description));
      figure.append(caption);
    }
    return figure;
  }));
}

function openProject(id, trigger) {
  const project = projects.find(project => project.id === id);
  opener = trigger;
  if (project) {
    heading.textContent = project.title;
    summary.textContent = project.summary;
    description.replaceChildren(...paragraphs(project.description));
    const projectLinks = project.links ?? [];
    links.hidden = !projectLinks.length;
    links.replaceChildren(...projectLinks.map(({ label, href }) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = label;
      item.append(link);
      return item;
    }));
    tags.replaceChildren(...project.tags.map(text => {
      const tag = document.createElement('li');
      tag.textContent = text;
      return tag;
    }));
    tools.hidden = !project.tags.length;
    renderGallery(project.photos);
    status.hidden = true;
    content.hidden = false;
  } else {
    heading.textContent = 'Project details';
    content.hidden = true;
    status.hidden = false;
    status.textContent = 'This project could not be found.';
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[data-project]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openProject(link.dataset.project, link);
});

for (const modal of [dialog, imageDialog]) {
  let backdropPress = false;
  modal.addEventListener('pointerdown', event => { backdropPress = event.target === modal; });
  modal.addEventListener('click', event => {
    if (backdropPress && event.target === modal) modal.close();
  });
}
dialog.addEventListener('close', () => {
  opener?.focus({ preventScroll: true });
  const url = new URL(location.href);
  if (url.searchParams.has('project')) {
    url.searchParams.delete('project');
    history.replaceState(history.state, '', url);
  }
});

const requestedProject = new URLSearchParams(location.search).get('project');
if (requestedProject) openProject(requestedProject);
