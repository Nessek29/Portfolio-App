// The avatar walks along the river towards the pointer, and jumps when you click or tap
{
    const hero = document.querySelector('.hero');
    const walker = document.getElementById('walker');
    const stillPlease = matchMedia('(prefers-reduced-motion: reduce)');
    const SPEED = 260; // pixels a second
    const JUMP = 620;
    const GRAVITY = 1900;

    let x = innerWidth * 0.46;
    let target = x;
    let height = 0;
    let rise = 0;
    let last = 0;
    let running = false;

    const limit = (value) => Math.max(8, Math.min(value, hero.clientWidth - walker.clientWidth - 8));

    function frame(now) {
        const seconds = Math.min((now - last) / 1000, 0.05);
        last = now;

        const distance = target - x;
        const step = SPEED * seconds;
        const walking = Math.abs(distance) > step;
        x = walking ? x + Math.sign(distance) * step : target;

        rise -= GRAVITY * seconds;
        height = Math.max(0, height + rise * seconds);
        if (height === 0) rise = 0;

        walker.classList.toggle('walking', walking && height === 0);
        walker.style.transform = `translate(${x}px, ${-height}px)`;

        running = walking || height > 0;
        if (running) requestAnimationFrame(frame);
    }

    function wake() {
        if (running || stillPlease.matches) return;
        running = true;
        last = performance.now();
        requestAnimationFrame(frame);
    }

    function follow(event) {
        target = limit(event.clientX - walker.clientWidth / 2);
        wake();
    }

    hero.addEventListener('pointermove', follow);
    hero.addEventListener('pointerdown', (event) => {
        if (event.target.closest('a')) return;
        if (height === 0) {
            rise = JUMP;
            height = 1;
        }
        follow(event);
    });
    addEventListener('resize', () => {
        target = limit(target);
        wake();
    });
}

// Copy the email address. If the browser refuses, select it so the visitor can copy it themselves.
{
    const button = document.getElementById('copy');
    const email = document.getElementById('email');
    button.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(email.textContent);
            button.textContent = 'Copied';
        } catch {
            getSelection().selectAllChildren(email);
            button.textContent = 'Press copy';
        }
        setTimeout(() => { button.textContent = 'Copy email'; }, 2500);
    });
}
