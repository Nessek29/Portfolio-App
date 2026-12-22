// Makes the link that opens a ready-written email. Kept apart from the page so it can be tested.
function emailLink(address, name, message) {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    // Email uses \r\n for a new line
    const body = `${message.trim().replace(/\r?\n/g, '\r\n')}\r\n\r\n${cleanName}`;
    return `mailto:${address}?subject=${encodeURIComponent(`Message from ${cleanName}`)}&body=${encodeURIComponent(body)}`;
}

if (typeof module !== 'undefined') module.exports = emailLink;
