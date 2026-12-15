import { type ReactNode } from "react";

type ParseMarkdownOptions = {
  baseUrl?: string;
  fullDocument?: boolean;
  format?: "markdown" | "rst";
};

export function parseMarkdown(
  text: string,
  options: ParseMarkdownOptions = {},
): ReactNode {
  if (!text) return text;

  if (options.format === "rst") {
    return parseMarkdown(convertRstToMarkdown(text), {
      ...options,
      format: "markdown",
    });
  }

  const lines = text.replace(/\r\n?/g, "\n").trim().split("\n");
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (/^<p(?:\s+[^>]*)?>$/i.test(line.trim())) {
      const htmlLines = [line];
      index += 1;
      while (index < lines.length && !/<\/p>\s*$/i.test(lines[index])) {
        htmlLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) htmlLines.push(lines[index++]);

      const html = htmlLines.join("\n");
      const image = /<img\b([^>]*)>/i.exec(html);
      if (image) {
        const src = getHtmlAttribute(image[1], "src");
        const alt = getHtmlAttribute(image[1], "alt");
        const requestedWidth = Number(getHtmlAttribute(image[1], "width"));
        const centered = /align\s*=\s*["']center["']/i.test(html);
        blocks.push(
          <span
            className={centered ? "markdown-image markdown-image--centered" : "markdown-image"}
            key={blocks.length}
          >
            <img
              src={resolveUrl(src, options.baseUrl)}
              alt={alt}
              width={Number.isFinite(requestedWidth) && requestedWidth > 0
                ? requestedWidth
                : undefined}
              loading="lazy"
            />
          </span>,
        );
        continue;
      }
      index -= htmlLines.length;
    }

    const linkedImage =
      /^\[!\[([^\]]*)\]\(([^)]+)\)\]\(([^)]+)\)$/.exec(line);
    if (linkedImage) {
      const href = resolveUrl(linkedImage[3], options.baseUrl);
      blocks.push(
        <a key={blocks.length} href={href || undefined} target="_blank" rel="noreferrer">
          <img
            src={resolveUrl(linkedImage[2], options.baseUrl)}
            alt={linkedImage[1]}
            loading="lazy"
          />
        </a>,
      );
      index += 1;
      continue;
    }

    if (/^```/.test(line)) {
      const language = line.replace(/^```/, "").trim();
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !/^```\s*$/.test(lines[index])) {
        code.push(lines[index]);
        index += 1;
      }
      index += 1;
      blocks.push(
        <pre key={blocks.length} data-language={language || undefined}>
          <code>{code.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const content = parseInline(heading[2], options);
      if (level === 1) blocks.push(<h1 key={blocks.length}>{content}</h1>);
      else if (level === 2) blocks.push(<h2 key={blocks.length}>{content}</h2>);
      else if (level === 3) blocks.push(<h3 key={blocks.length}>{content}</h3>);
      else if (level === 4) blocks.push(<h4 key={blocks.length}>{content}</h4>);
      else if (level === 5) blocks.push(<h5 key={blocks.length}>{content}</h5>);
      else blocks.push(<h6 key={blocks.length}>{content}</h6>);
      index += 1;
      continue;
    }

    if (/^(\*\s*){3,}$|^(-\s*){3,}$/.test(line.trim())) {
      blocks.push(<hr key={blocks.length} />);
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        quote.push(lines[index].replace(/^>\s?/, ""));
        index += 1;
      }
      blocks.push(
        <blockquote key={blocks.length}>
          {parseMarkdown(quote.join("\n"), options)}
        </blockquote>,
      );
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items: ReactNode[] = [];
      while (index < lines.length && /^[-*]\s+/.test(lines[index])) {
        items.push(
          parseInline(lines[index].replace(/^[-*]\s+/, ""), options),
        );
        index += 1;
      }
      blocks.push(
        <ul key={blocks.length}>
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{item}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: ReactNode[] = [];
      while (index < lines.length && /^\d+\.\s+/.test(lines[index])) {
        items.push(
          parseInline(lines[index].replace(/^\d+\.\s+/, ""), options),
        );
        index += 1;
      }
      blocks.push(
        <ol key={blocks.length}>
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{item}</li>
          ))}
        </ol>,
      );
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^(#{1,6})\s+/.test(lines[index]) &&
      !/^```/.test(lines[index]) &&
      !/^>\s?/.test(lines[index]) &&
      !/^[-*]\s+/.test(lines[index]) &&
      !/^\d+\.\s+/.test(lines[index])
    ) {
      paragraph.push(lines[index]);
      index += 1;
    }
    blocks.push(
      options.fullDocument ? (
        <p key={blocks.length}>
          {parseInline(paragraph.join("\n"), options)}
        </p>
      ) : (
        <span key={blocks.length}>
          {parseInline(paragraph.join("\n"), options)}
        </span>
      ),
    );
  }

  return <>{blocks}</>;
}

function parseInline(
  text: string,
  options: ParseMarkdownOptions,
): ReactNode {
  if (!text) return text;

  const parts: ReactNode[] = [];
  const pattern =
    /(\*\*(.+?)\*\*)|(__(.+?)__)|(~~(.+?)~~)|(``([^`]+)``)|(`([^`]+)`)|(!\[([^\]]*)\]\(([^)]+)\))|(\[([^\]]+)\]\(([^)]+)\))|(\^(.+?)\^)|(~(.+?)~)|(\*(.+?)\*)|\\(.)/g;
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    addText(parts, text.slice(cursor, match.index));

    if (match[1]) {
      parts.push(<strong key={parts.length}>{parseInline(match[2], options)}</strong>);
    } else if (match[3]) {
      parts.push(<u key={parts.length}>{parseInline(match[4], options)}</u>);
    } else if (match[5]) {
      parts.push(<s key={parts.length}>{parseInline(match[6], options)}</s>);
    } else if (match[7] || match[9]) {
      parts.push(<code key={parts.length}>{match[8] || match[10]}</code>);
    } else if (match[11]) {
      parts.push(
        <img
          key={parts.length}
          src={resolveUrl(match[13], options.baseUrl)}
          alt={match[12]}
          loading="lazy"
        />,
      );
    } else if (match[14]) {
      const href = resolveUrl(match[16], options.baseUrl);
      parts.push(
        <a
          key={parts.length}
          href={href || undefined}
          target="_blank"
          rel="noreferrer"
        >
          {parseInline(match[15], options)}
        </a>,
      );
    } else if (match[17]) {
      parts.push(<sup key={parts.length}>{parseInline(match[18], options)}</sup>);
    } else if (match[19]) {
      parts.push(<sub key={parts.length}>{parseInline(match[20], options)}</sub>);
    } else if (match[21]) {
      parts.push(<em key={parts.length}>{parseInline(match[22], options)}</em>);
    } else if (match[23]) {
      parts.push(match[23]);
    }

    cursor = pattern.lastIndex;
  }

  addText(parts, text.slice(cursor));
  return parts.length > 0 ? <>{parts}</> : text;
}

function addText(parts: ReactNode[], text: string) {
  const lines = text.split("\n");
  lines.forEach((line, index) => {
    if (index > 0) parts.push(<br key={`br-${parts.length}`} />);
    if (line) parts.push(line);
  });
}

function resolveUrl(value: string, baseUrl?: string) {
  try {
    const url = baseUrl ? new URL(value, baseUrl) : new URL(value);
    return ["http:", "https:", "mailto:"].includes(url.protocol)
      ? url.toString()
      : "";
  } catch {
    return "";
  }
}

function getHtmlAttribute(attributes: string, name: string) {
  const quoted = new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, "i").exec(attributes);
  if (quoted) return quoted[1];
  const unquoted = new RegExp(`${name}\\s*=\\s*([^\\s>]+)`, "i").exec(attributes);
  return unquoted?.[1] ?? "";
}

function convertRstToMarkdown(text: string) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const references = new Map<string, string>();

  lines.forEach((line) => {
    const target = /^\.\.\s+_([^:]+):\s*(.+)$/.exec(line);
    if (target) references.set(target[1].trim().toLowerCase(), target[2].trim());
  });

  const result: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    if (/^\.\.\s+_[^:]+:/.test(line)) continue;

    const headingUnderline = /^([=\-~])\1{2,}\s*$/.exec(lines[index + 1] ?? "");
    if (headingUnderline && line.trim()) {
      const levels = { "=": 1, "-": 2, "~": 3 } as const;
      result.push(
        `${"#".repeat(levels[headingUnderline[1] as keyof typeof levels])} ${line.trim()}`,
      );
      index += 1;
      continue;
    }

    const codeBlock = /^\.\.\s+code-block::\s*(\S+)\s*$/.exec(line);
    if (codeBlock) {
      result.push(`\`\`\`${codeBlock[1]}`);
      index += 1;
      while (index < lines.length && !lines[index].trim()) index += 1;
      while (index < lines.length && (/^\s{3,}/.test(lines[index]) || !lines[index].trim())) {
        result.push(lines[index].replace(/^\s{3}/, ""));
        index += 1;
      }
      result.push("```");
      index -= 1;
      continue;
    }

    result.push(
      line.replace(/`([^`]+)`_/g, (full, label: string) => {
        const href = references.get(label.toLowerCase());
        return href ? `[${label}](${href})` : full;
      }),
    );
  }

  return result.join("\n");
}
