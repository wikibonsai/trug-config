// eslint formatter: per-problem lines plus an always-printed summary computed
// from the run itself (yarn 4 is silent on success, and the default stylish
// formatter prints nothing when clean). the summary verb is configured by
// which entry file the script's -f names (eslint.format.formatter.mjs).
export function summaryWith(verb) {
  return function summary(results) {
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
    out += `${mark} ${results.length} files ${verb} · ${errors} errors · ${warnings} warnings\n`;
    return out;
  };
}

export default summaryWith('linted');
