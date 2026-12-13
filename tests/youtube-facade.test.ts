// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { initYoutubeFacades } from '../src/scripts/youtube-facade';

beforeEach(() => {
  document.body.innerHTML = `
    <div class="frame">
      <a class="yt" href="https://www.youtube.com/watch?v=dQw4w9WgXcQ" data-yt-id="dQw4w9WgXcQ" data-yt-title="Canlı">
        <img src="/thumb.webp" alt="" /><span>Videoyu oynat</span>
      </a>
    </div>`;
});

describe('YouTube facade', () => {
  it('loads no iframe before a click', () => {
    initYoutubeFacades();
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('replaces the facade with a nocookie iframe on click', () => {
    initYoutubeFacades();
    const a = document.querySelector('a')!;
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    a.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    const frames = document.querySelectorAll('iframe');
    expect(frames).toHaveLength(1);
    expect(frames[0].src.startsWith('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')).toBe(true);
    expect(frames[0].title).toBe('Canlı');
    expect(document.querySelector('a.yt')).toBeNull();
  });
});
