// The maths and the typing rules, with no page code, so they can be tested on their own.
(function (root) {
    const OPERATORS = '+-*/';
    const MAX_LENGTH = 60;

    const isOperator = (char) => char !== undefined && char !== '' && OPERATORS.includes(char);

    // Split "12.5*-3" into [12.5, '*', '-', 3]. Returns null if anything is not allowed.
    function tokenize(expression) {
        const tokens = [];
        const pattern = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?)|([+\-*/]))/iy;
        const text = expression.trim();
        while (pattern.lastIndex < text.length) {
            const match = pattern.exec(text);
            if (!match) return null;
            tokens.push(match[1] !== undefined ? Number(match[1]) : match[2]);
        }
        return tokens;
    }

    // Work out an expression, doing * and / before + and -.
    // Returns { value } or { error }. It never runs the text as code.
    function evaluate(expression) {
        const tokens = tokenize(expression);
        if (!tokens || tokens.length === 0) return { error: 'Error' };
        let position = 0;

        function number() {
            let sign = 1;
            while (tokens[position] === '-' || tokens[position] === '+') {
                if (tokens[position] === '-') sign = -sign;
                position++;
            }
            const value = tokens[position++];
            return typeof value === 'number' ? sign * value : NaN;
        }

        let dividedByZero = false;
        function term() {
            let value = number();
            while (tokens[position] === '*' || tokens[position] === '/') {
                const operator = tokens[position++];
                const next = number();
                if (operator === '/' && next === 0) dividedByZero = true;
                value = operator === '*' ? value * next : value / next;
            }
            return value;
        }

        let value = term();
        while (tokens[position] === '+' || tokens[position] === '-') {
            const operator = tokens[position++];
            const next = term();
            value = operator === '+' ? value + next : value - next;
        }

        if (dividedByZero) return { error: "Can't divide by 0" };
        if (position < tokens.length || !Number.isFinite(value)) return { error: 'Error' };
        return { value };
    }

    function formatNumber(number) {
        if (!Number.isFinite(number)) return 'Error';
        if (number === 0) return '0';
        const size = Math.abs(number);
        if (size >= 1e15 || size < 1e-6) {
            return number.toExponential(6).replace(/\.?0+e/, 'e');
        }
        // 12 digits hides rounding noise such as 0.1 + 0.2 = 0.30000000000000004
        return Number.isInteger(number) ? String(number) : String(Number(number.toPrecision(12)));
    }

    // Where the number being typed starts. Knows that the "-" in "1e-7" is not an operator.
    function currentNumber(expression) {
        const match = expression.match(/(?:\d+\.?\d*|\.\d*)(?:e[+-]?\d*)?$/i);
        return match ? match[0] : '';
    }

    // Add one key press to the expression, ignoring anything that would make it invalid.
    function append(expression, key) {
        if (expression.length >= MAX_LENGTH) return expression;
        const last = expression.slice(-1);

        if (isOperator(key)) {
            if (expression === '0') return key === '-' ? '-' : '0' + key;
            if (expression === '-') return expression;
            if (isOperator(last)) {
                // "5*" then "-" is a negative number: "5*-3"
                if (key === '-' && (last === '*' || last === '/')) return expression + key;
                return expression.replace(/[+\-*/]+$/, '') + key;
            }
            return expression + key;
        }

        const number = currentNumber(expression);
        if (key === '.') {
            if (/[.e]/i.test(number)) return expression;
            return number === '' ? expression + '0.' : expression + '.';
        }
        if (/^\d$/.test(key)) {
            // Replace a lone 0, so "05" can't be typed
            return number === '0' ? expression.slice(0, -1) + key : expression + key;
        }
        return expression;
    }

    function deleteLast(expression) {
        // Removing the 7 from "1e-7" must not leave a broken "1e-"
        return expression.slice(0, -1).replace(/e[+-]?$/i, '') || '0';
    }

    // CE: remove the number being typed and keep the rest of the calculation.
    function clearEntry(expression) {
        const number = currentNumber(expression);
        const rest = number ? expression.slice(0, -number.length) : expression.slice(0, -1);
        return rest || '0';
    }

    // The answer to show while typing. A half-typed "5+" shows 5, not an error.
    function preview(expression) {
        const complete = expression.replace(/[+\-*/]+$/, '');
        if (!complete) return '0';
        const result = evaluate(complete);
        return result.error || formatNumber(result.value);
    }

    // Symbols people read, kept apart from the ones the maths uses.
    function toDisplay(expression) {
        return expression.replace(/\*/g, '×').replace(/\//g, '÷').replace(/(?<!e)-/gi, '−');
    }

    const Calculator = {
        append, clearEntry, deleteLast, evaluate, formatNumber, preview, toDisplay
    };
    if (typeof module !== 'undefined') module.exports = Calculator;
    else root.Calculator = Calculator;
})(typeof self !== 'undefined' ? self : this);
