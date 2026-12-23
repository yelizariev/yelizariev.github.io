#!/usr/bin/env python3
"""
Compile Markdown against Template into HTML.

Usage:
    python Markdown2HTML.py <markdown_file> [output.html]

PORTAL (template) is taken from the YAML front matter of the markdown file.
It can be either a local file path or a URL.
"""
import argparse
import re
import sys
from urllib.parse import urlparse
import urllib.request
from pathlib import Path

import frontmatter
import markdown
from bs4 import BeautifulSoup
from liquid import parse

def compile_liquid(template: str, context: dict) -> str:
    """Render a Liquid template with the given context."""
    return parse(template).render(context)

def extract_yaml_front_matter(markdown_content: str) -> dict:
    """Extract YAML front matter using python-frontmatter."""
    post = frontmatter.loads(markdown_content)
    return dict(post.metadata or {})

def remove_front_matter(markdown_content):
    # Find the front matter and remove it from the content
    front_matter_match = re.match(r'---\n.*?\n---', markdown_content, re.DOTALL)
    if front_matter_match:
        return markdown_content[front_matter_match.end():]
    else:
        return markdown_content

def compile_markdown_to_html(markdown_content: str, eval_context: dict) -> str:
    """Convert Markdown to HTML and apply custom transformations (witch, mermaid, links, images)."""
    yaml_data = extract_yaml_front_matter(markdown_content)
    markdown_content = remove_front_matter(markdown_content)
    teleport = yaml_data.get("TELEPORT", "https://yelizariev.github.io/?debug=%s")

    # Compile Markdown content to HTML using GitHub-flavored extensions
    html = markdown.markdown(
        markdown_content,
        extensions=["fenced_code", "tables", "codehilite"]
    )

    soup = BeautifulSoup(html, "html.parser")

    # Process <witch> tags with MAGIC templates
    for witch in soup.find_all("witch"):
        witch_attrs = dict(witch.attrs)
        witch_body = witch.decode_contents()

        template_url = witch_attrs.get("MAGIC") or witch_attrs.get("magic")
        if not template_url:
            continue

        try:
            template = get_content(template_url)
        except Exception as e:
            print(f"MAGIC link doesn't work: {template_url} — {e}", file=sys.stderr)
            continue

        witch_context = eval_context.copy()
        witch_context["witch"] = {
            "HTML": witch_body,
            "attrs": witch_attrs,
        }
        try:
            new_witch_html = compile_liquid(template, witch_context)
        except Exception as e:
            new_witch_html = f"<pre>{e}</pre>"

        placeholder = witch
        parent_p = witch.find_parent("p")

        # If the <p> contains only the <witch> tag, replace the whole <p>
        if parent_p and len(parent_p.contents) == 1 and parent_p.contents[0] == witch:
            placeholder = parent_p

        placeholder.replace_with(BeautifulSoup(new_witch_html, "html.parser"))

    # Handle mermaid code blocks written as ```mermaid ... ```
    for code_tag in soup.find_all("code"):
        if code_tag.string and code_tag.string.strip().startswith("mermaid"):
            cleaned_code = "\n".join(code_tag.string.strip().split("\n")[1:])
            pre_tag = soup.new_tag("pre", **{"class": "mermaid"})
            pre_tag.string = cleaned_code
            if code_tag.parent:
                code_tag.parent.replace_with(pre_tag)

    # Also handle fenced mermaid via language-mermaid class
    for pre_tag in soup.find_all("pre"):
        code_tag = pre_tag.find("code", class_="language-mermaid")
        if code_tag:
            pre_tag["class"] = "mermaid"
            pre_tag.string = code_tag.string or ""

    # Rewrite all <a href> to a debug URL
    if teleport:
        for a in soup.find_all("a", href=True):
            original_url = a["href"]
            if original_url.startswith(("mailto:", "javascript:", "#")):
                continue
            escaped_url = urllib.parse.quote(original_url, safe="")
            a["href"] = teleport % escaped_url

    # VooDoo Magic: wrap lone images and remove empty paragraphs
    for p in soup.find_all("p"):
        if not p.text.strip() and not p.find():
            p.decompose()
            continue

        if len(p.contents) == 1 and getattr(p.contents[0], "name", None) == "img":
            img_tag = p.contents[0]
            new_div = soup.new_tag("div", **{"class": "voo"})
            inner_div = soup.new_tag("div", **{"class": "doo"})
            inner_div.append(img_tag)
            new_div.append(inner_div)
            p.replace_with(new_div)

    return str(soup)

def is_url(path: str) -> bool:
    """Check if the given string is a URL."""
    try:
        result = urlparse(path)
        return all([result.scheme in ("http", "https"), result.netloc])
    except Exception:
        return False


def get_content(source: str) -> str:
    """
    Load content from a local file or from a URL.
    """
    if is_url(source):
        try:
            with urllib.request.urlopen(source, timeout=15) as response:
                return response.read().decode("utf-8")
        except Exception as e:
            raise RuntimeError(f"Failed to download PORTAL from URL: {source} — {e}") from e
    else:
        path = Path(source)
        if not path.is_file():
            raise RuntimeError(f"PORTAL file not found: {source}")
        return path.read_text(encoding="utf-8")


def markdown_handler(markdown_content: str, eval_context: dict) -> str:
    """Main processing: extract YAML, compile MD→HTML, apply PORTAL template."""
    try:
        yaml_data = extract_yaml_front_matter(markdown_content)
        eval_context["markdown"] = {
            "yaml": yaml_data,
            "RAW": markdown_content,
            "TEXT": remove_front_matter(markdown_content),
        }
    except Exception as e:
        raise RuntimeError(f"YAML structure problem: {e}") from e

    # PORTAL must be present in front matter
    portal_source = yaml_data.get("PORTAL")
    if not portal_source:
        raise RuntimeError("PORTAL is not defined in the front matter")

    html = compile_markdown_to_html(markdown_content, eval_context)
    eval_context["markdown"]["HTML"] = html

    try:
        template = get_content(str(portal_source))
    except Exception as e:
        raise RuntimeError(f"PORTAL doesn't work: {portal_source} — {e}") from e

    try:
        html = compile_liquid(template, eval_context)
    except Exception as e:
        raise RuntimeError(f"PORTAL is broken: {portal_source} — {e}") from e

    return html


def main():
    parser = argparse.ArgumentParser(
        description="Compile Markdown (+ PORTAL Liquid template) to HTML. "
                    "PORTAL is taken from the YAML front matter (local path or URL)."
    )
    parser.add_argument("markdown_file", help="Path to the input Markdown file")
    parser.add_argument(
        "output_file",
        nargs="?",
        help="Path to write the resulting HTML (default: stdout)",
    )
    args = parser.parse_args()

    md_path = Path(args.markdown_file)
    if not md_path.is_file():
        print(f"Markdown file not found: {md_path}", file=sys.stderr)
        sys.exit(1)

    markdown_content = md_path.read_text(encoding="utf-8")
    eval_context = {}

    try:
        result_html = markdown_handler(markdown_content, eval_context)
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)

    if args.output_file:
        out_path = Path(args.output_file)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(result_html, encoding="utf-8")
        print(f"Wrote {args.output_file}")
    else:
        print(result_html)


if __name__ == "__main__":
    main()
