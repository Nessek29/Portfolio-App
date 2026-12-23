const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const pages = fs.readdirSync(root, { recursive: true })
    .map(String)
    .filter((file) => file.endsWith('.html') && !file.includes('node_modules'));

test('every link, picture, style and script on every page exists', () => {
    assert.ok(pages.length >= 7);
    for (const page of pages) {
        const html = fs.readFileSync(path.join(root, page), 'utf8');
        for (const [, link] of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
            if (/^(https:|mailto:)/.test(link)) continue;
            const [file, id] = link.split('#');
            if (file) assert.ok(fs.existsSync(path.join(root, path.dirname(page), file)), `${page}: ${link}`);
            else assert.ok(html.includes(`id="${id}"`), `${page}: ${link}`);
        }
    }
});

test('every picture on the home page has a description or is marked as decoration', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    for (const [image] of html.matchAll(/<img[^>]*>/g)) assert.match(image, / alt="/);
});

test('every project the topic picker can point to has a section on the page', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const script = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
    const topics = script.slice(script.indexOf('TOPICS'), script.indexOf('const router'));
    const ids = [...topics.matchAll(/^ {12}'?([\w-]+)'?: '/gm)].map((match) => match[1]);
    assert.ok(ids.length >= 8);
    for (const id of ids) {
        assert.ok(html.includes(`data-id="${id}"`), id);
        assert.ok(html.includes(` id="${id}"`), id);
    }
    const values = [...html.matchAll(/name="role" value="(\w+)"/g)].map((match) => match[1]);
    for (const value of values) assert.match(topics, new RegExp(`${value}: \\{`));
});
