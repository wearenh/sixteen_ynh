const THEME_FONT_CSS = `@font-face{font-family:"Righteous";src:url("/fonts/Righteous-400.woff2") format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:"VT323";src:url("/fonts/VT323-400.woff2") format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:"Fredoka";src:url("/fonts/Fredoka-variable.woff2") format("woff2");font-weight:500 600;font-display:swap}`;

/** Side-frame HTML names these families. Inject the self-hosted faces so the iframe does not ask Google. */
export function injectThemeFonts(html: string) {
  if (!html || html.includes("/fonts/Righteous-400.woff2")) return html;
  const tag = `<style>${THEME_FONT_CSS}</style>`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (open) => `${open}${tag}`);
  return html;
}

export function wrapHtmlDocument(html: string) {
  const trimmed = html.trim();
  if (/<!doctype/i.test(trimmed) || /<html[\s>]/i.test(trimmed)) {
    return trimmed;
  }
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    html, body { margin: 0; height: 100%; background: #121214; color: #f4f4f5; font-family: ui-sans-serif, system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
    body { padding: 40px 24px 24px; box-sizing: border-box; overflow: auto; }
    * { box-sizing: border-box; }
  </style>
</head>
<body>
${trimmed}
</body>
</html>`;
}
