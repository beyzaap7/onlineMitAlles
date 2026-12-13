// YouTube videos start as a local thumbnail link. Only after a click is the
// youtube-nocookie player loaded, so opening the page contacts no third party.

export function initYoutubeFacades(root: ParentNode = document): void {
  root.querySelectorAll<HTMLAnchorElement>('a[data-yt-id]').forEach((a) => {
    a.addEventListener('click', (event) => {
      event.preventDefault();
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${a.dataset.ytId}?autoplay=1`;
      iframe.title = a.dataset.ytTitle ?? '';
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      iframe.className = 'yt-player';
      a.replaceWith(iframe);
      iframe.focus();
    });
  });
}
