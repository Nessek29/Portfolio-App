// The page: buttons, keyboard, history and theme. The maths lives in calculator.js.
const HISTORY_KEY = 'calculator-history';
const THEME_KEY = 'calculator-theme';
const MAX_HISTORY = 20;

const expressionDisplay = document.getElementById('expression');
const resultDisplay = document.getElementById('result');
const historyList = document.getElementById('historyList');
const themeBtn = document.getElementById('themeBtn');

let expression = '0';
let justCalculated = false; // after "=", a digit starts a new calculation
let history = loadHistory();

// Storage can be turned off (private windows), so the calculator must work without it.
function save(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch {
        // Nothing to do: it just won't be remembered
    }
}

function load(key) {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function updateDisplay(result = Calculator.preview(expression)) {
    expressionDisplay.textContent = Calculator.toDisplay(expression);
    resultDisplay.textContent = Calculator.toDisplay(result);
}

function press(key) {
    resultDisplay.classList.remove('error');
    if (key === '=') return calculate();

    if (key === 'clear') {
        expression = '0';
    } else if (key === 'entry') {
        expression = Calculator.clearEntry(expression);
    } else if (key === 'delete') {
        expression = Calculator.deleteLast(expression);
    } else {
        const startsNewNumber = /[\d.]/.test(key);
        expression = Calculator.append(justCalculated && startsNewNumber ? '0' : expression, key);
    }
    justCalculated = false;
    updateDisplay();
}

function calculate() {
    if (expression === '0' || justCalculated) return;

    const result = Calculator.evaluate(expression);
    if (result.error) {
        updateDisplay(result.error);
        resultDisplay.classList.add('error');
        return;
    }

    const answer = Calculator.formatNumber(result.value);
    history = [{ expression, result: answer }, ...history].slice(0, MAX_HISTORY);
    saveHistory();
    expression = answer;
    justCalculated = true;
    updateDisplay();
}

// History
function loadHistory() {
    try {
        const saved = JSON.parse(load(HISTORY_KEY));
        if (!Array.isArray(saved)) return [];
        return saved
            .filter((item) => item && typeof item.expression === 'string' && typeof item.result === 'string'
                && !Calculator.evaluate(item.result).error)
            .slice(0, MAX_HISTORY);
    } catch {
        return []; // damaged data: start again rather than break the page
    }
}

function saveHistory() {
    save(HISTORY_KEY, JSON.stringify(history));
    showHistory();
}

function showHistory() {
    historyList.replaceChildren();
    if (history.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'no-history';
        empty.textContent = 'No calculations yet';
        historyList.append(empty);
        return;
    }
    for (const item of history) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'history-item';
        button.title = 'Use this answer';

        const sum = document.createElement('span');
        sum.className = 'history-expression';
        sum.textContent = Calculator.toDisplay(item.expression);

        const answer = document.createElement('span');
        answer.className = 'history-result';
        answer.textContent = '= ' + Calculator.toDisplay(item.result);

        button.append(sum, answer);
        button.addEventListener('click', () => {
            expression = item.result;
            justCalculated = true;
            resultDisplay.classList.remove('error');
            updateDisplay();
        });
        historyList.append(button);
    }
}

document.getElementById('clearHistory').addEventListener('click', () => {
    history = [];
    saveHistory();
});

// Theme
function setTheme(dark) {
    document.body.classList.toggle('dark-theme', dark);
    themeBtn.textContent = dark ? '☀' : '☾';
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
}

themeBtn.addEventListener('click', () => {
    const dark = !document.body.classList.contains('dark-theme');
    setTheme(dark);
    save(THEME_KEY, dark ? 'dark' : 'light');
});

// Buttons
const keyButtons = document.querySelectorAll('[data-key]');
keyButtons.forEach((button) => {
    button.addEventListener('click', () => press(button.dataset.key));
});

// Keyboard
const KEYBOARD = {
    Enter: '=', '=': '=', Escape: 'clear', Delete: 'entry', Backspace: 'delete', ',': '.', x: '*', X: '*'
};

document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return; // leave Ctrl+C, zoom etc. alone

    const key = KEYBOARD[event.key] || (/^[\d.+\-*/]$/.test(event.key) ? event.key : null);
    if (!key) return;

    // Enter on a button reached with Tab should press that button
    const onButton = document.activeElement instanceof HTMLButtonElement;
    if (event.key === 'Enter' && onButton && document.activeElement.matches(':focus-visible')) return;

    event.preventDefault();
    press(key);

    const button = document.querySelector(`[data-key="${key}"]`);
    button.classList.add('btn-pressed');
    setTimeout(() => button.classList.remove('btn-pressed'), 100);
});

setTheme(load(THEME_KEY) === 'dark');
showHistory();
updateDisplay();
