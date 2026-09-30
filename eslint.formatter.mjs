// eslint formatter: per-problem lines plus an always-printed summary computed
// from the run itself (yarn 4 is silent on success, and the default stylish
// formatter prints nothing when clean).
export default function summary(results) {
  let out = '';
  let errors = 0;
  let warnings = 0;
  for (const result of results) {
    for (const msg of result.messages) {
      if (msg.severity === 2) { errors++; } else { warnings++; }
      const rule = msg.ruleId ? `  [${msg.ruleId}]` : '';
      out += `${result.filePath}:${msg.line}:${msg.column}  ${msg.severity === 2 ? 'error' : 'warning'}  ${msg.message}${rule}\n`;
    }
  }
  const mark = (errors > 0) ? '✗' : (warnings > 0) ? '⚠' : '✨';
  // the format gate runs this same formatter; it sets WB_ESLINT_VERB=formatted
  const verb = globalThis.process?.env?.WB_ESLINT_VERB || 'linted';
  out += `${mark} ${results.length} files ${verb} · ${errors} errors · ${warnings} warnings\n`;
  return out;
}
