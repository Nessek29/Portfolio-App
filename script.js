// Theme: the visitor's choice, or their device's setting until they choose
const THEME_KEY = 'portfolio-theme';
const themeBtn = document.getElementById('themeBtn');

function setTheme(dark) {
    document.documentElement.classList.toggle('dark-theme', dark);
    themeBtn.textContent = dark ? '☀' : '☾';
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
}

function savedTheme() {
    try {
        return localStorage.getItem(THEME_KEY);
    } catch {
        return null; // storage is turned off
    }
}

setTheme(savedTheme() ? savedTheme() === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);

themeBtn.addEventListener('click', () => {
    const dark = !document.documentElement.classList.contains('dark-theme');
    setTheme(dark);
    try {
        localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch {
        // The theme still changes, but won't be remembered
    }
});

// Mobile menu
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');

function setMenu(open) {
    hamburger.classList.toggle('active', open);
    navMenu.classList.toggle('active', open);
    hamburger.setAttribute('aria-expanded', open);
}

hamburger.addEventListener('click', () => setMenu(!navMenu.classList.contains('active')));
navMenu.addEventListener('click', (event) => {
    if (event.target.matches('.nav-link')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navMenu.classList.contains('active')) {
        setMenu(false);
        hamburger.focus();
    }
});

// Fade cards in as they come into view
const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('shown');
        observer.unobserve(entry.target);
    }
}, { threshold: 0.1 });

document.querySelectorAll('.project-card, .stat, .contact-form').forEach((element) => {
    element.classList.add('reveal');
    observer.observe(element);
});

// Contact form: this site has no server, so it opens the visitor's own email app
const form = document.getElementById('contactForm');
form.addEventListener('submit', (event) => {
    event.preventDefault();
    const address = document.getElementById('emailLink').textContent.trim();
    location.href = emailLink(address, form.elements.name.value, form.elements.message.value);
    document.getElementById('formNote').textContent =
        `Your email app should open now. If it doesn't, write to ${address}.`;
});
