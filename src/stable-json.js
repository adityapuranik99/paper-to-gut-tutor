function sortValue(value) {
  if (Array.isArray(value)) {
    return value.map(sortValue);
  }

  if (value && typeof value === 'object') {
    const sorted = {};
    for (const key of Object.keys(value).sort()) {
      sorted[key] = sortValue(value[key]);
    }
    return sorted;
  }

  return value;
}

export function stableStringify(value, spacing = 2) {
  return `${JSON.stringify(sortValue(value), null, spacing)}\n`;
}

export function stableHashInput(value) {
  return JSON.stringify(sortValue(value));
}
