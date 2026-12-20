import React, { Fragment, useMemo, useState } from "react";

function safeHref(value) {
  const href = String(value || "").trim();
  if (!href || /^(javascript|data|vbscript):/i.test(href)) return "#";
  return href;
}

function renderInline(source, keyPrefix = "inline") {
  const pattern = /(!?\[[^\]]*\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*]+\*|_[^_]+_)/g;
  const parts = String(source).split(pattern).filter(Boolean);
  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith("![")) {
      const match = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (!match) return part;
      return <img key={key} className="md-image" src={safeHref(match[2])} alt={match[1]} loading="lazy" />;
    }
    if (part.startsWith("[")) {
      const match = part.match(/^\[([^\]]+)\]\(([^\s)]+)(?:\s+['"]([^'"]*)['"])?\)$/);
      if (!match) return part;
      const href = safeHref(match[2]);
      const external = /^https?:\/\//i.test(href);
      return <a key={key} href={href} title={match[3] || undefined} target={external ? "_blank" : undefined} rel={external ? "noreferrer noopener" : undefined}>{renderInline(match[1], key)}</a>;
    }
    if (part.startsWith("`")) return <code key={key} className="md-inline-code">{part.slice(1, -1)}</code>;
    if (part.startsWith("**") || part.startsWith("__")) return <strong key={key}>{renderInline(part.slice(2, -2), key)}</strong>;
    if (part.startsWith("~~")) return <del key={key}>{renderInline(part.slice(2, -2), key)}</del>;
    if (part.startsWith("*") || part.startsWith("_")) return <em key={key}>{renderInline(part.slice(1, -1), key)}</em>;
    return part;
  });
}

const LANGUAGE_ALIASES = {
  sh: "bash", shell: "bash", zsh: "bash", console: "bash", shellsession: "bash",
  js: "javascript", jsx: "javascript", mjs: "javascript", cjs: "javascript",
  ts: "typescript", tsx: "typescript", py: "python", python3: "python",
  yml: "yaml", jsonc: "json", html5: "html", xml: "html", svg: "html",
  scss: "css", sass: "css", htm: "html", text: "text", plaintext: "text",
  golang: "go", "c++": "cpp", cxx: "cpp", h: "c", hpp: "cpp", ps1: "powershell", patch: "diff"
};
const LANGUAGE_LABELS = { javascript: "JavaScript", typescript: "TypeScript", bash: "Bash", python: "Python", json: "JSON", yaml: "YAML", html: "HTML", css: "CSS", sql: "SQL", markdown: "Markdown", diff: "Diff", java: "Java", go: "Go", rust: "Rust", c: "C", cpp: "C++", powershell: "PowerShell", text: "纯文本" };
const KEYWORDS = {
  javascript: new Set("async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch this throw try typeof var void while with yield interface type enum implements package private protected public".split(" ")),
  typescript: new Set("abstract any as asserts async await bigint boolean break case catch class const constructor continue debugger declare default delete do else enum export extends finally for from function get if implements import in infer instanceof interface is keyof let module namespace never new number object of package private protected public readonly require global return set static string super switch symbol this throw type typeof undefined unique unknown var void while with yield".split(" ")),
  python: new Set("and as assert async await break class continue def del elif else except exec finally for from global if import in is lambda nonlocal not or pass print raise return try while with yield".split(" ")),
  bash: new Set("if then else elif fi for while until do done case esac function select in time coproc declare typeset local export readonly unset shift source return exit break continue eval exec set shopt trap".split(" ")),
  yaml: new Set("true false null yes no on off".split(" ")),
  sql: new Set("add all alter analyze and as asc authorization backup between by cascade case cast check column commit constraint create cross current_date current_time database default delete desc distinct drop else end exists explain false fetch for foreign from full function grant group having ilike in index inner insert into is join key left like limit not null offset on or order outer primary procedure references release returning right rollback row rows schema select set table then to true truncate union unique update using values view when where with".split(" ")),
  java: new Set("abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while var record sealed permits".split(" ")),
  go: new Set("break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var".split(" ")),
  rust: new Set("as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while".split(" ")),
  c: new Set("auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while".split(" ")),
  cpp: new Set("alignas alignof and asm auto bool break case catch char class const constexpr const_cast continue decltype default delete do double dynamic_cast else enum explicit export extern false float for friend goto if inline int long mutable namespace new noexcept not nullptr operator or private protected public register reinterpret_cast return short signed sizeof static static_assert static_cast struct switch template this thread_local throw true try typedef typeid typename union unsigned using virtual void volatile while wchar_t".split(" ")),
  powershell: new Set("begin break catch class continue data do dynamicparam else elseif end exit filter finally for foreach from function if in param process return switch throw trap try until using var while workflow".split(" "))
};
const CONSTANTS = new Set("true false null undefined nan infinity none True False None NotImplemented Ellipsis NaN Infinity NULL TRUE FALSE".split(" "));
const BUILTINS = {
  python: new Set("abs all any ascii bin bool breakpoint bytearray bytes callable chr classmethod compile complex delattr dict dir divmod enumerate eval filter float format frozenset getattr globals hasattr hash help hex id input int isinstance issubclass iter len list locals map max memoryview min next object oct open ord pow print property range repr reversed round set setattr slice sorted staticmethod str sum super tuple type vars zip".split(" ")),
  bash: new Set("awk basename cat cd chmod chown cp curl cut date df diff dirname echo env find git grep head kill ln ls mkdir mv node npm npx ping printf ps pwd python python3 rm rmdir sed sh sleep sort ssh sudo tail tar tee touch tr uname uniq wc xargs yarn pnpm docker".split(" ")),
  javascript: new Set("Array BigInt Boolean Date Error Map Math Number Object Promise Proxy Reflect RegExp Set String Symbol WeakMap WeakSet console document fetch JSON Intl navigator parseFloat parseInt setInterval setTimeout window".split(" "))
};

function languageKey(language) {
  const raw = String(language || "text").toLowerCase().trim();
  return LANGUAGE_ALIASES[raw] || raw || "text";
}

function tokenClass(token, language, nextText, previousText) {
  if (/^\s+$/.test(token)) return "";
  if (/^\/\/|^\/\*|^#/.test(token)) return "tok-comment";
  if (/^["'`]/.test(token)) return language === "json" && /^".*"$/.test(token) && /^\s*:/.test(nextText) ? "tok-property" : "tok-string";
  if (/^\$/.test(token)) return "tok-variable";
  if (/^(?:0[xX][\da-fA-F]+|0[bB][01]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?n?)$/.test(token)) return "tok-number";
  if (/^(?:--?[a-zA-Z][\w-]*)$/.test(token) && language === "bash") return "tok-flag";
  if (/^[A-Za-z_$][\w$]*$/.test(token)) {
    if ((language === "json" || language === "yaml") && /^\s*:/.test(nextText)) return "tok-property";
    if (language === "bash" && /^\s*=/.test(nextText)) return "tok-variable";
    if (KEYWORDS[language]?.has(token)) return "tok-keyword";
    if (CONSTANTS.has(token)) return "tok-constant";
    if (BUILTINS[language]?.has(token)) return "tok-builtin";
    if (/^\s*\(/.test(nextText)) return "tok-function";
    if (previousText === ".") return "tok-property";
    return "";
  }
  if (/^(?:===?|!==?|=>|\+\+|--|&&|\|\||\?\?|\?\.|<=?|>=?|\*\*|<<|>>|\+=|-=|\*=|\/=|%=)$/.test(token)) return "tok-operator";
  if (/^[{}()[\].,;:]$/.test(token)) return "tok-punctuation";
  return "";
}

function highlightLine(line, language, state, lineIndex) {
  if (language === "diff") {
    const diffClass = line.startsWith("+") ? "tok-diff-add" : line.startsWith("-") ? "tok-diff-remove" : line.startsWith("@@") ? "tok-diff-meta" : line.startsWith("diff ") || line.startsWith("index ") ? "tok-comment" : "";
    return diffClass ? <span className={diffClass}>{line}</span> : line;
  }
  const output = [];
  let index = 0;
  let previousText = "";
  while (index < line.length) {
    const rest = line.slice(index);
    if (state.blockComment) {
      const end = rest.indexOf("*/");
      const part = end < 0 ? rest : rest.slice(0, end + 2);
      output.push(<span className="tok-comment" key={`${lineIndex}-${index}`}>{part}</span>);
      index += part.length;
      if (end >= 0) state.blockComment = false;
      previousText = part.slice(-1);
      continue;
    }
    if ((["javascript", "typescript", "java", "go", "rust", "c", "cpp", "css"].includes(language)) && rest.startsWith("//")) {
      output.push(<span className="tok-comment" key={`${lineIndex}-${index}`}>{rest}</span>);
      break;
    }
    if ((["javascript", "typescript", "java", "go", "rust", "c", "cpp", "css"].includes(language)) && rest.startsWith("/*")) {
      const end = rest.indexOf("*/", 2);
      const part = end < 0 ? rest : rest.slice(0, end + 2);
      output.push(<span className="tok-comment" key={`${lineIndex}-${index}`}>{part}</span>);
      index += part.length;
      if (end < 0) state.blockComment = true;
      previousText = part.slice(-1);
      continue;
    }
    if (["python", "bash", "yaml", "powershell"].includes(language) && rest.startsWith("#")) {
      output.push(<span className="tok-comment" key={`${lineIndex}-${index}`}>{rest}</span>);
      break;
    }
    if (language === "sql" && rest.startsWith("--")) {
      output.push(<span className="tok-comment" key={`${lineIndex}-${index}`}>{rest}</span>);
      break;
    }
    if (language === "html" && rest.startsWith("<!--")) {
      const end = rest.indexOf("-->", 4);
      const part = end < 0 ? rest : rest.slice(0, end + 3);
      output.push(<span className="tok-comment" key={`${lineIndex}-${index}`}>{part}</span>);
      index += part.length;
      previousText = part.slice(-1);
      continue;
    }
    const char = line[index];
    if (/\s/.test(char)) {
      const match = rest.match(/^\s+/)[0];
      output.push(match);
      index += match.length;
      continue;
    }
    if (char === "'" || char === '"' || (char === "`" && ["javascript", "typescript"].includes(language))) {
      let end = index + 1;
      while (end < line.length) {
        if (line[end] === "\\") { end += 2; continue; }
        if (line[end] === char) { end += 1; break; }
        end += 1;
      }
      const token = line.slice(index, end);
      const isProperty = ["json", "yaml"].includes(language) && char === '"' && /^\s*:/.test(line.slice(end));
      output.push(<span className={isProperty ? "tok-property" : "tok-string"} key={`${lineIndex}-${index}`}>{token}</span>);
      index = end;
      previousText = token.slice(-1);
      continue;
    }
    if (char === "$" && ["bash", "python", "javascript", "typescript", "powershell"].includes(language)) {
      const match = rest.match(/^\$(?:\{[^}]+\}|[A-Za-z_][\w]*|[0-9?#@!$-]?)/);
      if (match?.[0]) {
        output.push(<span className="tok-variable" key={`${lineIndex}-${index}`}>{match[0]}</span>);
        index += match[0].length;
        previousText = match[0].slice(-1);
        continue;
      }
    }
    const number = rest.match(/^(?:0[xX][\da-fA-F]+|0[bB][01]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?n?)/);
    if (number) {
      output.push(<span className="tok-number" key={`${lineIndex}-${index}`}>{number[0]}</span>);
      index += number[0].length;
      previousText = number[0].slice(-1);
      continue;
    }
    if (/[A-Za-z_$]/.test(char)) {
      const match = rest.match(/^[A-Za-z_$][\w$-]*/)[0];
      const nextText = line.slice(index + match.length);
      let cls = tokenClass(match, language, nextText, previousText);
      if (language === "bash" && !cls && /^\s*:/.test(nextText)) cls = "tok-property";
      if (language === "bash" && !cls && /^(?:sudo|env|command|exec)\s/.test(line.slice(0, index + match.length + 1))) cls = "tok-command";
      if (language === "bash" && !cls && /(?:^|\|\||&&|;|\|)\s*$/.test(line.slice(0, index)) && !KEYWORDS.bash.has(match)) cls = "tok-command";
      output.push(cls ? <span className={cls} key={`${lineIndex}-${index}`}>{match}</span> : match);
      index += match.length;
      previousText = match.slice(-1);
      continue;
    }
    if (language === "bash" && char === "-") {
      const flag = rest.match(/^-{1,2}[A-Za-z][\w-]*/);
      if (flag) {
        output.push(<span className="tok-flag" key={`${lineIndex}-${index}`}>{flag[0]}</span>);
        index += flag[0].length;
        previousText = flag[0].slice(-1);
        continue;
      }
    }
    const operator = rest.match(/^(?:===?|!==?|=>|\+\+|--|&&|\|\||\?\?|\?\.|<=?|>=?|\*\*|<<|>>|\+=|-=|\*=|\/=|%=)/);
    const token = operator?.[0] || char;
    const cls = tokenClass(token, language, line.slice(index + token.length), previousText);
    output.push(cls ? <span className={cls} key={`${lineIndex}-${index}`}>{token}</span> : token);
    index += token.length;
    previousText = token;
  }
  return output;
}

function highlightCode(code, language) {
  const key = languageKey(language);
  const state = { blockComment: false };
  const lines = String(code).split("\n");
  return lines.map((line, index) => <Fragment key={`line-${index}`}>{highlightLine(line, key, state, index)}{index < lines.length - 1 ? "\n" : ""}</Fragment>);
}

function CodeBlock({ code, language }) {
  const [copied, setCopied] = useState(false);
  const key = languageKey(language);
  const label = LANGUAGE_LABELS[key] || (key === "text" ? "纯文本" : key.toUpperCase());
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="md-code-card">
      <div className="md-code-header">
        <span className="md-code-language">{label}</span>
        <button className="md-code-copy" type="button" onClick={copyCode} aria-label="复制代码">{copied ? "已复制" : "复制代码"}</button>
      </div>
      <pre className="md-code-block"><code className={`language-${key}`}>{highlightCode(code, key)}</code></pre>
    </div>
  );
}

function isBlockStart(lines, index) {
  const line = lines[index] || "";
  if (!line.trim()) return true;
  if (/^\s*(```|~~~)/.test(line) || /^\s{0,3}#{1,6}\s+/.test(line) || /^\s{0,3}(---+|___+|\*\*\*+)\s*$/.test(line) || /^\s*>/.test(line) || /^\s*(?:[-*+]|\d+[.)])\s+/.test(line)) return true;
  if (index + 1 < lines.length && line.includes("|") && /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[index + 1])) return true;
  return false;
}

function splitTableRow(line) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map(cell => cell.replace(/\\\|/g, "|").trim());
}

function slugify(text) {
  return String(text).toLowerCase().trim().replace(/[`*_~]/g, "").replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s+/g, "-");
}

function parseMarkdown(markdown) {
  const lines = String(markdown || "").replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let index = 0;
  let blockKey = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) { index += 1; continue; }
    const fence = line.match(/^\s*(```|~~~)\s*([\w.+-]*)?.*$/);
    if (fence) {
      const codeLines = [];
      index += 1;
      while (index < lines.length && !new RegExp(`^\\s*${fence[1]}\\s*$`).test(lines[index])) codeLines.push(lines[index++]);
      if (index < lines.length) index += 1;
      blocks.push(<CodeBlock code={codeLines.join("\n")} language={fence[2] || "text"} key={`block-${blockKey++}`} />);
      continue;
    }
    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      const id = slugify(text) || `heading-${blockKey}`;
      const HeadingTag = `h${level}`;
      blocks.push(<HeadingTag className={`md-heading md-h${level}`} id={id} key={`block-${blockKey++}`}>{renderInline(text, id)}</HeadingTag>);
      index += 1;
      continue;
    }
    if (/^\s{0,3}(---+|___+|\*\*\*+)\s*$/.test(line)) {
      blocks.push(<hr className="md-divider" key={`block-${blockKey++}`} />);
      index += 1;
      continue;
    }
    if (index + 1 < lines.length && line.includes("|") && /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[index + 1])) {
      const headerCells = splitTableRow(line);
      const separators = splitTableRow(lines[index + 1]);
      const aligns = separators.map(cell => cell.startsWith(":") && cell.endsWith(":") ? "center" : cell.endsWith(":") ? "right" : "left");
      const rows = [];
      index += 2;
      while (index < lines.length && lines[index].trim() && lines[index].includes("|")) rows.push(splitTableRow(lines[index++]));
      blocks.push(<div className="md-table-wrap" key={`block-${blockKey++}`}><table className="md-table"><thead><tr>{headerCells.map((cell, cellIndex) => <th key={cellIndex} style={{ textAlign: aligns[cellIndex] || "left" }}>{renderInline(cell, `th-${cellIndex}`)}</th>)}</tr></thead><tbody>{rows.map((row, rowIndex) => <tr key={rowIndex}>{headerCells.map((_, cellIndex) => <td key={cellIndex} style={{ textAlign: aligns[cellIndex] || "left" }}>{renderInline(row[cellIndex] || "", `td-${rowIndex}-${cellIndex}`)}</td>)}</tr>)}</tbody></table></div>);
      continue;
    }
    if (/^\s{0,3}>/.test(line)) {
      const quoteLines = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) quoteLines.push(lines[index++].replace(/^\s*>\s?/, ""));
      blocks.push(<blockquote className="md-blockquote" key={`block-${blockKey++}`}>{parseMarkdown(quoteLines.join("\n"))}</blockquote>);
      continue;
    }
    const listMatch = line.match(/^\s{0,3}([-*+]|\d+[.)])\s+(.*)$/);
    if (listMatch) {
      const ordered = /^\d/.test(listMatch[1]);
      const listItems = [];
      while (index < lines.length) {
        const match = lines[index].match(/^\s{0,3}([-*+]|\d+[.)])\s+(.*)$/);
        if (!match || /^\d/.test(match[1]) !== ordered) break;
        const task = match[2].match(/^\[([ xX])\]\s+(.*)$/);
        listItems.push({ text: task ? task[2] : match[2], checked: task ? task[1].toLowerCase() === "x" : null });
        index += 1;
      }
      const ListTag = ordered ? "ol" : "ul";
      blocks.push(<ListTag className="md-list" key={`block-${blockKey++}`}>{listItems.map((item, itemIndex) => <li key={itemIndex}>{item.checked !== null && <input className="md-task-checkbox" type="checkbox" checked={item.checked} readOnly />}<span>{renderInline(item.text, `li-${itemIndex}`)}</span></li>)}</ListTag>);
      continue;
    }
    const paragraphLines = [line];
    index += 1;
    while (index < lines.length && !isBlockStart(lines, index)) paragraphLines.push(lines[index++]);
    blocks.push(<p className="md-paragraph" key={`block-${blockKey++}`}>{paragraphLines.map((paragraphLine, lineIndex) => <Fragment key={lineIndex}>{lineIndex > 0 && <br />}{renderInline(paragraphLine, `p-${blockKey}-${lineIndex}`)}</Fragment>)}</p>);
  }
  return blocks;
}

export function MarkdownContent({ content }) {
  const blocks = useMemo(() => parseMarkdown(content), [content]);
  return <div className="markdown-content">{blocks.length ? blocks : <p className="md-empty">此文档暂无内容。</p>}</div>;
}
