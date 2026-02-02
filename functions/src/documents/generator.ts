/**
 * US-065 -- Contract Generation from Template
 *
 * Takes template HTML content and variable values, produces a resolved
 * HTML string with all {{variable_key}} placeholders substituted.
 */

/**
 * Replace all `{{variable_key}}` placeholders in the template content
 * with the corresponding values from the provided map.
 */
export function resolveTemplate(
  templateContent: string,
  variables: Record<string, string>,
): string {
  return templateContent.replace(
    /\{\{(\w+)\}\}/g,
    (match, key: string) => variables[key] ?? match,
  );
}

/**
 * Generate a simple HTML document from resolved template content
 * suitable for storage as a contract version.
 */
export function generateHtmlDocument(
  title: string,
  resolvedContent: string,
): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: 'Times New Roman', serif; max-width: 800px; margin: 2rem auto; padding: 0 1rem; line-height: 1.6; color: #1a1a1a; }
    h1, h2, h3 { color: #111; }
    .variable { background: #fef3c7; padding: 0 2px; border-radius: 2px; }
  </style>
</head>
<body>
${resolvedContent}
</body>
</html>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
