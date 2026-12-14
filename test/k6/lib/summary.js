function collectChecks(group, checks) {
  Object.entries(group.checks || {}).forEach(([name, check]) => {
    checks.push({ name: check.name || name, passes: check.passes || 0, fails: check.fails || 0 });
  });
  Object.values(group.groups || {}).forEach((child) => collectChecks(child, checks));
}

export function sanitizedSummary(data, defaultOutput) {
  const metrics = {};
  Object.entries(data.metrics).forEach(([name, metric]) => {
    const values = { ...(metric.values || {}) };
    if (metric.type === 'rate' && typeof values.rate === 'number') {
      values.value = values.rate;
      delete values.rate;
    }
    if (metric.thresholds) {
      values.thresholds = {};
      Object.entries(metric.thresholds).forEach(([threshold, result]) => {
        values.thresholds[threshold] = !result.ok;
      });
    }
    metrics[name] = values;
  });
  const summary = {
    root_group: data.root_group,
    options: data.options,
    state: data.state,
    metrics,
  };
  const output = __ENV.K6_SUMMARY_FILE || defaultOutput;
  const checks = [];
  collectChecks(summary.root_group, checks);
  const summaryMetrics = summary.metrics;
  const rate = (name) => {
    const metric = summaryMetrics[name];
    return metric && typeof metric.value === 'number' ? `${(metric.value * 100).toFixed(2)}%` : 'n/a';
  };
  const count = (name) => {
    const metric = summaryMetrics[name];
    return metric && typeof metric.count === 'number' ? metric.count : 'n/a';
  };
  const log = [
    `Checks: ${checks.reduce((total, check) => total + check.passes, 0)} passed, ${checks.reduce((total, check) => total + check.fails, 0)} failed`,
    `Application errors (journey): ${rate('application_errors{phase:journey}')}`,
    `Transport errors (journey): ${rate('transport_errors{phase:journey}')}`,
    `Script errors: ${count('script_errors')}`,
    `Dropped iterations: ${count('dropped_iterations')}`,
  ];

  checks.forEach((check) => {
    log.push(`CHECK ${check.name}: ${check.passes} passed, ${check.fails} failed`);
  });
  Object.entries(summaryMetrics)
    .filter(([name]) => name.startsWith('endpoint_duration{endpoint:'))
    .sort(([left], [right]) => left.localeCompare(right))
    .forEach(([name, metric]) => {
      const endpoint = name.slice('endpoint_duration{endpoint:'.length).split(',')[0];
      const errorMetric = summaryMetrics[name.replace('endpoint_duration', 'application_errors')];
      const errorRate = errorMetric ? `${(errorMetric.value * 100).toFixed(2)}%` : 'n/a';
      log.push(`ENDPOINT ${endpoint}: avg=${metric.avg.toFixed(2)}ms; application_errors=${errorRate}`);
    });

  return {
    [output]: JSON.stringify(summary, null, 2),
    stdout: `${log.join('\n')}\n`,
  };
}
