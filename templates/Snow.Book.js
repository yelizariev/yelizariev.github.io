// Loaded with defer. Markdown has already been rendered by the template.
(() => {
    'use strict';

    const content = document.querySelector('body.audiobook .singularity-content');
    if (!content || document.querySelector('.book-player')) return;

    const chapters = [...content.querySelectorAll('a[href]:not([download])')]
        .filter(link => /\.mp3$/i.test(link.pathname));
    if (!chapters.length) return;

    const player = document.createElement('section');
    player.className = 'book-player';
    player.hidden = true;
    player.setAttribute('aria-label', 'Audiobook player');
    player.innerHTML = `
        <div class="book-bar">
            <div class="book-title" aria-live="polite"></div>
            <button type="button" aria-label="Previous chapter" title="Previous chapter">⏮︎</button>
            <audio controls preload="none" aria-label="Audiobook"></audio>
            <button type="button" aria-label="Next chapter" title="Next chapter">⏭︎</button>
            <button type="button" class="book-close" aria-label="Close player" title="Close player">×</button>
        </div>
        <div class="book-error" role="alert"></div>`;
    document.body.append(player);

    const audio = player.querySelector('audio');
    const title = player.querySelector('.book-title');
    const error = player.querySelector('.book-error');
    const [prev, next, close] = player.querySelectorAll('button');
    let current = -1;
    let request = 0;

    function measure() {
        document.documentElement.style.setProperty('--book-height', player.offsetHeight + 'px');
    }
    new ResizeObserver(measure).observe(player);

    function refresh() {
        chapters.forEach((link, index) => {
            if (current === index) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
            link.classList.toggle('is-playing', current === index && !audio.paused && !audio.ended);
        });
        prev.disabled = current <= 0;
        next.disabled = current >= chapters.length - 1;
    }

    async function play() {
        const id = ++request;
        error.textContent = '';
        try {
            await audio.play();
        } catch (e) {
            if (id !== request || e.name === 'AbortError') return;
            error.textContent = e.name === 'NotAllowedError'
                ? 'Press play to continue.'
                : 'Unable to play this chapter. Check the MP3 link.';
        }
    }

    function select(index) {
        const link = chapters[index];
        if (!link) return;
        current = index;
        title.textContent = title.title = link.textContent.trim();
        player.hidden = false;
        measure();
        audio.src = link.href;
        refresh();
        play();
    }

    chapters.forEach((link, index) => {
        link.classList.add('book-chapter');
        link.addEventListener('click', event => {
            if (event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
                event.metaKey || event.altKey || event.shiftKey) return;
            event.preventDefault();
            if (current !== index || audio.error) select(index);
            else if (audio.paused) play();
            else audio.pause();

            if (link.getBoundingClientRect().bottom > player.getBoundingClientRect().top) {
                link.scrollIntoView({ block: 'nearest' });
            }
        });
    });

    audio.addEventListener('play', refresh);
    audio.addEventListener('pause', refresh);
    audio.addEventListener('error', () => {
        if (current < 0) return;
        error.textContent = 'Unable to play this chapter. Check the MP3 link.';
        refresh();
    });
    audio.addEventListener('ended', () => {
        if (current < 0) return;
        if (current + 1 < chapters.length) select(current + 1);
        else refresh();
    });
    prev.addEventListener('click', () => select(current - 1));
    next.addEventListener('click', () => select(current + 1));
    close.addEventListener('click', () => {
        const link = chapters[current];
        current = -1;
        request++;
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
        player.hidden = true;
        measure();
        refresh();
        link?.focus({ preventScroll: true });
    });
})();
