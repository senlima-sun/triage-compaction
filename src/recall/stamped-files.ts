export function stampedFiles(fileNames: readonly string[], pattern: RegExp): string[] {
  const stampOf = (name: string): number => Number(pattern.exec(name)?.[1]);

  return fileNames.filter((name) => pattern.test(name)).toSorted((a, b) => stampOf(a) - stampOf(b));
}
