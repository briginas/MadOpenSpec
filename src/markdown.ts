export function withoutFences(text: string) {
  let fence: {char: string; count: number} | null = null;
  return text.split(/\r?\n/).map(line => {
    const match = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (match) {
      if (!fence) fence = {char: match[1][0], count: match[1].length};
      else if (match[1][0] === fence.char && match[1].length >= fence.count) fence = null;
      return '';
    }
    return fence ? '' : line;
  }).join('\n');
}
