// Say what you are hiring for, and the avatar walks to the matching projects and turns the lights on
{
    const TOPICS = {
        backend: {
            firstevent: 'Java and Spring Boot with a Solace broker',
            records: 'C#, ASP.NET Core and SQL Server',
        },
        frontend: {
            firstevent: 'React and TypeScript',
            'study-buddy': 'Search, matches and chat you can try',
            todo: 'Search, sorting and undo',
            calculator: 'Answers as you type',
            landly: 'Next.js and TypeScript, in three languages',
        },
        data: {
            employees: 'CSV import that explains each skipped row',
            records: 'Course and student averages',
            firstevent: 'Live messages and a funnel dashboard',
        },
        analysis: {
            firstevent: 'Shows where new users give up',
            records: 'Rules that protect grades from being lost',
            employees: 'Salary figures by department',
        },
    };
    const SPEED = 620; // street units a second
    const BESIDE_DOOR = 60;

    const topics = document.getElementById('topics');
    const scroller = document.getElementById('scroller');
    const walker = document.getElementById('walker');
    const status = document.getElementById('matches');
    const cards = [...document.querySelectorAll('[data-card]')];
    const houses = [...document.querySelectorAll('.house')];
    const stillPlease = matchMedia('(prefers-reduced-motion: reduce)');
    let x = 245;
    let trip = 0;

    const doorOf = (house) => Number(house.dataset.x) + BESIDE_DOOR;

    function place(to) {
        x = to;
        walker.setAttribute('transform', `translate(${x} 388) scale(1.45)`);
        // On a phone the street is wider than the screen, so keep the avatar in view
        const street = scroller.scrollWidth;
        if (street > scroller.clientWidth) scroller.scrollLeft = (x / 1594) * street - scroller.clientWidth / 2;
    }

    function walk(to, id) {
        walker.classList.add('walking');
        return new Promise((done) => {
            let last = performance.now();
            const step = (now) => {
                if (id !== trip) return done();
                const move = SPEED * Math.min((now - last) / 1000, 0.05);
                last = now;
                const left = to - x;
                if (Math.abs(left) <= move) {
                    place(to);
                    walker.classList.remove('walking');
                    return done();
                }
                place(x + Math.sign(left) * move);
                requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        });
    }

    const pause = (time) => new Promise((done) => { setTimeout(done, time); });

    function describe(chosen) {
        const name = topics.querySelector(':checked').closest('label').textContent.trim().toLowerCase();
        status.textContent = `Lights on: ${Object.keys(chosen).length} projects for ${name}`;
        for (const card of cards) {
            const label = card.querySelector('.match');
            label.textContent = chosen[card.dataset.card] || '';
            label.hidden = !label.textContent;
        }
    }

    async function deliver(topic) {
        const id = ++trip;
        const chosen = TOPICS[topic];
        describe(chosen);
        const stops = houses.filter((house) => house.dataset.id in chosen);
        for (const house of houses) house.classList.toggle('lit', stillPlease.matches && stops.includes(house));
        if (stillPlease.matches) return place(doorOf(stops[0]));

        // Start from whichever end of the round is closer
        if (Math.abs(doorOf(stops.at(-1)) - x) < Math.abs(doorOf(stops[0]) - x)) stops.reverse();
        for (const house of stops) {
            await walk(doorOf(house), id);
            if (id !== trip) return;
            house.classList.add('lit');
            walker.classList.add('hopping');
            await pause(360);
            walker.classList.remove('hopping');
            if (id !== trip) return;
        }
    }

    topics.addEventListener('change', (event) => deliver(event.target.value));
    deliver(topics.querySelector(':checked').value);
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
