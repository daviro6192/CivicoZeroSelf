const HTML_TAG_REGEX = /<\/?[a-z][^>]*>/gi;
const CONTROL_CHARS_REGEX = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

export function stripHtmlTags(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }
  return value.replace(HTML_TAG_REGEX, '').replace(CONTROL_CHARS_REGEX, '').trim();
}

export function sanitizeTextField({ value }: { value: unknown }): unknown {
  return stripHtmlTags(value);
}
