import type { Root } from "mdast";
import type { Plugin } from "unified";
import { SKIP, visit } from "unist-util-visit";
import { cardLocaleFromPath, cardStrings } from "#src/i18n/cards";

/**
 * `:::example` shows a fenced code block beside its real rendering.
 *
 *   :::example
 *   ```markdown
 *   | Variante | Usage |
 *   | :--- | :---: |
 *   ```
 *   :::
 *
 * With only the code block, the rendering is produced from that exact source by the page's
 * own parser, so callouts, KaTeX, Mermaid, Expressive Code and MDX components render as they
 * would in an article and the two sides can never drift apart. Imports in the snippet are shown
 * but not executed: the page imports the components it renders.
 *
 * Anything placed after the code block replaces the generated rendering, for the rare demo that
 * needs data or an import path specific to this documentation.
 */

interface MdNode {
  type: string;
  name?: string;
  value?: string;
  position?: unknown;
  attributes?: Record<string, string | null | undefined>;
  children?: MdNode[];
  data?: {
    hName?: string;
    hProperties?: Record<string, unknown>;
  };
}

const ESM_NODES = new Set(["mdxjsEsm"]);

function block(className: string, children: MdNode[], hName = "div", extra: Record<string, unknown> = {}): MdNode {
  return {
    type: "containerDirective",
    name: "example-part",
    attributes: {},
    children,
    data: { hName, hProperties: { class: className, ...extra } },
  };
}

const LANGUAGE_NAMES: Record<string, string> = { markdown: "Markdown", md: "Markdown", mdx: "MDX", html: "HTML" };

function label(text: string, language?: string | null): MdNode {
  const children: MdNode[] = [{ type: "text", value: text }];
  if (language) {
    // The header names the language, so the code block's own floating badge can go.
    children.push({
      type: "emphasis",
      children: [{ type: "text", value: LANGUAGE_NAMES[language] ?? language.toUpperCase() }],
      data: { hName: "span", hProperties: { class: "docs-example__language" } },
    });
  }
  return { type: "paragraph", children, data: { hName: "p", hProperties: { class: "docs-example__label" } } };
}

function stripPositions(node: MdNode): void {
  delete node.position;
  for (const child of node.children ?? []) stripPositions(child);
}

const remarkExample: Plugin<[], Root> = function () {
  // Parsing with the page's own processor keeps every syntax extension (GFM, directives, math,
  // MDX) that the surrounding article understands.
  const processor = this;

  return (tree, file) => {
    const strings = cardStrings[cardLocaleFromPath(file.path ?? file.history?.[0])].example;

    visit(tree, (raw) => {
      const node = raw as unknown as MdNode;
      if (node.type !== "containerDirective" || node.name !== "example") return;

      const [source, ...given] = node.children ?? [];
      if (!source || source.type !== "code" || typeof source.value !== "string") {
        file.fail("`:::example` must start with a fenced code block.", node as never);
      }

      let rendered = given;
      if (rendered.length === 0) {
        const parsed = processor.parse(source.value) as unknown as MdNode;
        rendered = (parsed.children ?? []).filter((child) => !ESM_NODES.has(child.type));
        rendered.forEach(stripPositions);
        if (rendered.length === 0) {
          file.fail(
            "`:::example` code renders nothing visible. Use a plain code block, or add the rendering after it.",
            node as never,
          );
        }
      }

      node.children = [
        block("docs-example__grid", [
          block("docs-example__pane docs-example__pane--code", [label(strings.code, (source as { lang?: string | null }).lang), source]),
          block("docs-example__pane docs-example__pane--render", [
            label(strings.render),
            block("docs-example__render", rendered),
          ]),
        ]),
      ];
      node.data = {
        hName: "div",
        hProperties: { class: "docs-example", role: "group", "aria-label": strings.group },
      };
      return SKIP;
    });
  };
};

export default remarkExample;
