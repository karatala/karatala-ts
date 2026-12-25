export interface ControlSurfaceDiagnostic {
    line: number;
    message: string;
    severity: "error" | "unsupported";
    /** Name of the Zone with the problem. Not set for a problem of the Surface. */
    zone?: string;
}

/** One statement of a format 2 document: its words and, when it opens a brace block, the statements inside. */
export interface BlockStatement {
    children: BlockStatement[];
    isBlock: boolean;
    line: number;
    words: string[];
}

interface Token {
    line: number;
    text: string;
    type: "close" | "newline" | "open" | "word";
}

function tokenize(source: string): Token[] {
    const tokens: Token[] = [];
    let line = 1;
    let position = 0;
    while (position < source.length) {
        const character = source[position];
        if (character === "\n") {
            tokens.push({ line, text: "\n", type: "newline" });
            line++;
            position++;
        } else if (character === " " || character === "\t" || character === "\r" || character === "\uFEFF") position++;
        else if (character === "/" && source[position + 1] === "/") {
            while (position < source.length && source[position] !== "\n") position++;
        } else if (character === "{" || character === "}") {
            tokens.push({ line, text: character, type: character === "{" ? "open" : "close" });
            position++;
        } else {
            const start = position;
            let insideQuote = false;
            let insideList = false;
            while (position < source.length) {
                const current = source[position];
                if (current === "\n") break;
                if (insideQuote) {
                    if (current === "\\") position++;
                    else if (current === "\"") insideQuote = false;
                } else if (current === "\"") insideQuote = true;
                else if (insideList) {
                    if (current === "]") insideList = false;
                } else if (current === "[") insideList = true;
                else if (current === " " || current === "\t" || current === "\r" || current === "{" || current === "}") break;
                position++;
            }
            tokens.push({ line, text: source.slice(start, position), type: "word" });
        }
    }
    return tokens;
}

/** Reads brace blocks and lines. Only `//` starts a comment. A `[ ... ]` list and a quoted text stay one word. */
export function parseBlockText(source: string, diagnostics: ControlSurfaceDiagnostic[]): BlockStatement[] {
    const tokens = tokenize(source);
    let tokenIdx = 0;

    function readStatements(openLine: number | null): BlockStatement[] {
        const statements: BlockStatement[] = [];
        let current: BlockStatement | null = null;
        while (tokenIdx < tokens.length) {
            const token = tokens[tokenIdx++];
            if (token.type === "newline") current = null;
            else if (token.type === "word") {
                if (!current) {
                    current = { children: [], isBlock: false, line: token.line, words: [] };
                    statements.push(current);
                }
                current.words.push(token.text);
            } else if (token.type === "open") {
                if (!current) {
                    current = { children: [], isBlock: false, line: token.line, words: [] };
                    statements.push(current);
                }
                current.isBlock = true;
                current.children = readStatements(token.line);
                current = null;
            } else if (openLine === null) diagnostics.push({ line: token.line, message: "This closing brace } has no opening brace {. Remove it or add the missing {.", severity: "error" });
            else return statements;
        }
        if (openLine !== null) diagnostics.push({ line: openLine, message: "This block has no closing brace }. Add } at the end of the block.", severity: "error" });
        return statements;
    }

    return readStatements(null);
}

/** Collects `Key=Value` words from the statement and from the plain lines inside its block. */
export function readProperties(statement: BlockStatement): Map<string, string> {
    const properties = new Map<string, string>();
    const words = [...statement.words, ...statement.children.filter((child) => !child.isBlock).flatMap((child) => child.words)];
    for (const word of words) {
        const match = word.match(/^([A-Za-z][A-Za-z0-9]*)=(.*)$/s);
        if (match) properties.set(match[1], match[2]);
    }
    return properties;
}

/** Reads `[ 0x90, 0x08, 0x7F ]` as numbers. Returns null when the text is not a list of numbers. */
export function readNumberList(text: string | undefined): number[] | null {
    const inner = text?.match(/^\[(.*)\]$/s)?.[1];
    if (inner === undefined) return null;
    const items = inner.split(",").map((item) => item.trim()).filter(Boolean);
    const numbers = items.map(Number);
    return items.length && numbers.every(Number.isFinite) ? numbers : null;
}
