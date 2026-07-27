/**
 * Utility functions for string transformation (casing & pluralization).
 */

export interface ResourceNames {
  raw: string;
  camel: string;
  pascal: string;
  kebab: string;
  pluralCamel: string;
  pluralPascal: string;
  pluralKebab: string;
}

export function toKebabCase(str: string): string {
  return str
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();
}

export function toPascalCase(str: string): string {
  const kebab = toKebabCase(str);
  return kebab
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
}

export function toCamelCase(str: string): string {
  const pascal = toPascalCase(str);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

export function pluralize(str: string): string {
  if (str.endsWith('y') && !/[aeiou]y$/i.test(str)) {
    return str.slice(0, -1) + 'ies';
  }
  if (
    str.endsWith('s') ||
    str.endsWith('x') ||
    str.endsWith('z') ||
    str.endsWith('ch') ||
    str.endsWith('sh')
  ) {
    return str + 'es';
  }
  return str + 's';
}

export function getResourceNames(name: string): ResourceNames {
  const kebab = toKebabCase(name);
  const pascal = toPascalCase(name);
  const camel = toCamelCase(name);

  const pluralKebab = pluralize(kebab);
  const pluralPascal = pluralize(pascal);
  const pluralCamel = pluralize(camel);

  return {
    raw: name,
    kebab,
    pascal,
    camel,
    pluralKebab,
    pluralPascal,
    pluralCamel,
  };
}
