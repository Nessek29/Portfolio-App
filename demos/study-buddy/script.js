// Page code for every page. Each page runs only the part whose elements it has.
const PROFILE_KEY = 'studyBuddyProfile';
const GROUPS_KEY = 'studyBuddyGroups';
const chatKey = (id) => `studyBuddyChat-${id}`;

const $ = (id) => document.getElementById(id);

function load(key) {
    try {
        return localStorage.getItem(key);
    } catch {
        return null; // storage is turned off
    }
}

function save(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // The page still works, but forgets when it is closed
    }
}

// Text always goes in as text, never as HTML, so a name or message can't run code
function element(tag, className, text, ...children) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    node.append(...children);
    return node;
}

function fillSelect(select, options) {
    for (const option of options) select.add(new Option(option, option));
}

// Register and matches
function setUpMatching(form) {
    fillSelect(form.elements.course, StudyBuddy.COURSES);
    fillSelect(form.elements.level, StudyBuddy.LEVELS);
    fillSelect(form.elements.learningStyle, StudyBuddy.STYLES);
    for (const time of StudyBuddy.TIMES) {
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.name = 'availability';
        box.value = time;
        $('times').append(element('label', 'check', '', box, time));
    }

    const saved = StudyBuddy.readProfile(load(PROFILE_KEY));
    if (saved) {
        for (const name of ['firstName', 'lastName', 'course', 'level', 'learningStyle']) {
            form.elements[name].value = saved[name];
        }
        form.querySelectorAll('[name="availability"]').forEach((box) => {
            box.checked = saved.availability.includes(box.value);
        });
        showMatches(saved);
    }

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(form);
        const { profile, errors = {} } = StudyBuddy.checkProfile({
            ...Object.fromEntries(data), availability: data.getAll('availability')
        });

        form.querySelectorAll('.field-error').forEach((node) => {
            node.textContent = errors[node.dataset.for] || '';
        });
        if (!profile) {
            const first = form.elements[Object.keys(errors)[0]];
            (first instanceof RadioNodeList ? first[0] : first).focus();
            return;
        }
        save(PROFILE_KEY, profile);
        showMatches(profile);
        $('matchesTitle').focus();
    });
}

function showMatches(profile) {
    const matches = StudyBuddy.findMatches(profile);
    $('submitBtn').textContent = 'Update my matches';
    $('matchesSection').hidden = false;
    $('matchesIntro').textContent = matches.length
        ? `${profile.firstName}, here are your matches, best first.`
        : 'No matches yet. Try adding more times when you are free.';

    $('matches').replaceChildren(...matches.map(({ student, points, reasons }) => {
        const link = element('a', 'btn btn-small', 'Start chat');
        link.href = `chat.html?user=${encodeURIComponent(student.id)}`;
        link.setAttribute('aria-label', `Start chat with ${student.firstName}`);
        return element('li', 'card', '',
            element('div', 'card-top', '',
                element('h3', '', `${student.firstName} ${student.lastName}`),
                element('span', 'badge', `${points}% match`)),
            element('p', 'muted', `${student.course} · ${student.level}`),
            element('ul', 'reasons', '', ...reasons.map((reason) => element('li', '', reason))),
            link);
    }));
}

// Chat
const REPLIES = [
    "Sounds good! What topic do you want to start with?",
    "I'm stuck on that one too. Let's work through it together.",
    "I have notes on that. I can bring them to our session.",
    "That time works for me. Library or online?",
    "Good question. Let's each try it, then compare answers."
];

function setUpChat(form) {
    const id = new URLSearchParams(location.search).get('user');
    const buddy = StudyBuddy.STUDENTS.find((student) => student.id === id);

    $('chatPeople').replaceChildren(...StudyBuddy.STUDENTS
        .filter((student) => student === buddy || StudyBuddy.readMessages(load(chatKey(student.id))).length)
        .map((student) => {
            const link = element('a', '', student.firstName);
            link.href = `chat.html?user=${student.id}`;
            if (student === buddy) link.setAttribute('aria-current', 'page');
            return element('li', '', '', link);
        }));

    if (!buddy) {
        form.hidden = true;
        $('chatEmpty').hidden = false;
        return;
    }

    const input = $('messageInput');
    input.maxLength = StudyBuddy.MAX_MESSAGE;
    $('chatTitle').textContent = `Chat with ${buddy.firstName} ${buddy.lastName}`;
    let messages = StudyBuddy.readMessages(load(chatKey(id)));

    function show(message) {
        const name = message.type === 'sent' ? 'You' : `${buddy.firstName} (automatic reply)`;
        const time = new Date(message.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
        $('chatMessages').append(element('li', `message ${message.type}`, '',
            element('span', 'message-name', name),
            element('span', 'message-text', message.text),
            element('span', 'message-time', time)));
        $('chatMessages').scrollTop = $('chatMessages').scrollHeight;
    }

    function add(text, type) {
        const message = { text, type, at: new Date().toISOString() };
        messages = [...messages, message];
        save(chatKey(id), messages);
        show(message);
    }

    messages.forEach(show);
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        add(text, 'sent');
        input.value = '';
        input.focus();
        const reply = REPLIES[messages.filter((message) => message.type === 'received').length % REPLIES.length];
        setTimeout(() => add(reply, 'received'), 900);
    });
}

// Groups
function setUpGroups(form) {
    fillSelect(form.elements.course, StudyBuddy.COURSES);
    fillSelect(form.elements.time, StudyBuddy.TIMES);
    let groups = StudyBuddy.readGroups(load(GROUPS_KEY));

    function change(next) {
        groups = next;
        save(GROUPS_KEY, groups);
        showGroups();
    }

    function showGroups() {
        $('groups').replaceChildren(...groups.map((group) => {
            const full = StudyBuddy.isFull(group);
            const button = element('button', 'btn btn-small', group.joined ? (group.own ? 'Delete' : 'Leave') : full ? 'Full' : 'Join');
            button.type = 'button';
            button.dataset.id = group.id;
            button.disabled = full && !group.joined;
            button.setAttribute('aria-label', `${button.textContent}: ${group.name}`);
            button.addEventListener('click', () => {
                change(group.own ? groups.filter((other) => other.id !== group.id)
                    : StudyBuddy.toggleGroup(groups, group.id));
                ($('groups').querySelector(`[data-id="${group.id}"]`) || $('groupsTitle')).focus();
            });
            const top = element('div', 'card-top', '', element('h3', '', group.name));
            if (group.joined) top.append(element('span', 'badge', 'Joined'));
            return element('li', 'card', '', top,
                element('p', 'muted', `${group.course} · ${group.time}`),
                element('p', '', `${StudyBuddy.memberCount(group)} of ${group.capacity} places taken`),
                button);
        }));
    }

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const result = StudyBuddy.createGroup(groups, Object.fromEntries(new FormData(form)));
        $('groupError').textContent = result.error || '';
        if (result.error) return;
        change(result.groups);
        form.reset();
        $('groupsTitle').focus();
    });
    showGroups();
}

if ($('registrationForm')) setUpMatching($('registrationForm'));
if ($('chatForm')) setUpChat($('chatForm'));
if ($('groupForm')) setUpGroups($('groupForm'));
