export interface RenderOptions {
  strict?: boolean;
  env?: Record<string, string | undefined>;
}

export interface RenderResult {
  output: string;
  missing: string[];
  replacements: number;
}

const PLACEHOLDER = /\$\{([A-Za-z_][A-Za-z0-9_]*)(?::-([^}]*))?\}/g;

export function renderTemplate(source: string, options: RenderOptions = {}): RenderResult {
  const env = options.env ?? process.env;
  const missing = new Set<string>();
  let replacements = 0;

  const output = source.replace(PLACEHOLDER, (match, rawName: string, fallback: string | undefined) => {
    const value = env[rawName];

    if (value !== undefined) {
      replacements += 1;
      return value;
    }

    if (fallback !== undefined) {
      replacements += 1;
      return fallback;
    }

    missing.add(rawName);
    return match;
  });

  return {
    output,
    missing: [...missing].sort(),
    replacements,
  };
}
