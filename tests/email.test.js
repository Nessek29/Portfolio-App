const test = require('node:test');
const assert = require('node:assert/strict');
const emailLink = require('../email.js');

test('keeps special characters and new lines in the message', () => {
    const link = new URL(emailLink('me@example.com', ' Zoë  & Co ', 'Hi!\n1 + 1 = 2? #yes & <b>'));
    assert.equal(link.pathname, 'me@example.com');
    const read = (name) => decodeURIComponent(link.search.match(new RegExp(`[?&]${name}=([^&]*)`))[1]);
    assert.equal(read('subject'), 'Message from Zoë & Co');
    assert.equal(read('body'), 'Hi!\r\n1 + 1 = 2? #yes & <b>\r\n\r\nZoë & Co');
});

test('a name cannot add other people to the email', () => {
    assert.doesNotMatch(emailLink('me@example.com', 'A&cc=b@example.com', 'Hi'), /[?&]cc=/);
});
