// Pick what you are hiring for, and the message is delivered to the projects that match
{
    const TOPICS = {
        backend: {
            firstevent: 'Java and Spring Boot with a Solace broker',
            records: 'C#, ASP.NET Core and SQL Server',
        },
        frontend: {
            firstevent: 'React and TypeScript',
            'study-buddy': 'Search, matches and chat you can try',
            todo: 'Keyboard friendly, works on phones',
        },
        data: {
            employees: 'CSV import that explains each skipped row',
            firstevent: 'Live messages and a funnel dashboard',
            records: 'Course and student averages',
        },
        analysis: {
            firstevent: 'Shows where new users give up',
            records: 'Rules that protect grades from being lost',
            employees: 'Salary figures by department',
        },
    };
    const router = document.getElementById('router');
    const wires = router.querySelector('.wires');
    const broker = router.querySelector('.broker');
    const inputs = [...router.querySelectorAll('input')];
    const rows = [...router.querySelectorAll('li')];
    const stillPlease = matchMedia('(prefers-reduced-motion: reduce)');
    let delivery = 0;

    const matches = () => TOPICS[inputs.find((input) => input.checked).value];

    function path(from, to, on) {
        const wire = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const middle = (from.x + to.x) / 2;
        const down = (from.y + to.y) / 2;
        const curve = from.sideways
            ? `C${middle} ${from.y} ${middle} ${to.y}`
            : `C${from.x} ${down} ${to.x} ${down}`;
        wire.setAttribute('d', `M${from.x} ${from.y}${curve} ${to.x} ${to.y}`);
        wire.classList.toggle('on', on);
        return wire;
    }

    // Side by side on a wide screen. Stacked on a narrow one, where one line in and one out is enough.
    function draw() {
        const base = router.getBoundingClientRect();
        const box = (element) => {
            const { left, right, top, bottom } = element.getBoundingClientRect();
            return { left: left - base.left, right: right - base.left, top: top - base.top, bottom: bottom - base.top, x: (left + right) / 2 - base.left, y: (top + bottom) / 2 - base.top };
        };
        const centre = box(broker);
        const chosen = matches();
        const wide = box(rows[0]).left > centre.right;
        let paths;
        if (wide) {
            const into = inputs.map((input) => {
                const label = box(input.closest('label'));
                return path({ x: label.right, y: label.y, sideways: true }, { x: centre.left, y: centre.y }, input.checked);
            });
            const out = rows.map((row) => {
                const item = box(row);
                return path({ x: centre.right, y: centre.y, sideways: true }, { x: item.left, y: item.y }, row.dataset.id in chosen);
            });
            paths = [...into, ...out];
        } else {
            const choices = box(router.querySelector('fieldset'));
            paths = [
                path({ x: centre.x, y: choices.bottom }, { x: centre.x, y: centre.top }, true),
                path({ x: centre.x, y: centre.bottom }, { x: centre.x, y: box(rows[0]).top - 40 }, true),
            ];
        }
        paths.sort((a, b) => a.classList.contains('on') - b.classList.contains('on'));
        wires.replaceChildren(...paths);
        const lit = paths.filter((wire) => wire.classList.contains('on'));
        return { into: lit.slice(0, 1), out: lit.slice(1) };
    }

    function travel(paths, id) {
        const dots = paths.map((wire) => {
            const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            dot.setAttribute('r', 7);
            wires.append(dot);
            return { dot, wire, length: wire.getTotalLength() };
        });
        return new Promise((done) => {
            const start = performance.now();
            const step = (now) => {
                const part = Math.max(0, Math.min((now - start) / 420, 1));
                for (const { dot, wire, length } of dots) {
                    const point = wire.getPointAtLength(length * part);
                    dot.setAttribute('cx', point.x);
                    dot.setAttribute('cy', point.y);
                }
                if (part < 1 && id === delivery) return requestAnimationFrame(step);
                for (const { dot } of dots) dot.remove();
                done();
            };
            step(start);
        });
    }

    function show() {
        const chosen = matches();
        for (const row of rows) {
            const reason = chosen[row.dataset.id];
            row.classList.toggle('on', Boolean(reason));
            row.querySelector('span').textContent = reason || '';
        }
    }

    async function deliver() {
        const id = ++delivery;
        show();
        const { into, out } = draw();
        if (stillPlease.matches) return;
        broker.classList.remove('busy');
        await travel(into, id);
        if (id !== delivery) return;
        broker.classList.add('busy');
        await travel(out, id);
    }

    for (const input of inputs) input.addEventListener('change', deliver);
    const resize = new ResizeObserver(() => { delivery++; draw(); });
    resize.observe(router);
    show();
    document.fonts.ready.then(deliver);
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
