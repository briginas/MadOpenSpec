import {Failure, fail, type Code} from './report.ts';
import {digest, type Query} from './session.ts';

export type Table = Record<string, unknown>;
export type Decode = (path: string, data: Buffer, code: Code) => Promise<Table>;
export type Source<T> = {
  path: string;
  hash?: string;
  value?: T;
  error?: Code;
  plansOnly?: boolean;
  changedNames?: Set<string>;
};

function names(data: Buffer) {
  if (!data.length) return [];
  const entries = data.toString('latin1').split('\0');
  if (entries.pop() !== '') fail('READER_UNAVAILABLE');
  if (entries.some((name) => !name || name === '.' || name === '..' || /[^\x20-\x7e]|[\\/]/.test(name)))
    fail('UNSAFE_PATH');
  return entries.sort();
}

// Keep the original value or discard it. Never mix a new observation into
// a result assembled from earlier evidence.
export function sources(query: Query, decode: Decode) {
  const rechecks: (() => Promise<void>)[] = [];
  async function observe(op: 'F' | 'L', path: string) {
    try {
      const result = await query(op, path);
      if (!result) return {key: 'absent'};
      const listing = op === 'L' ? names(result.data) : undefined;
      const bytes = listing ? Buffer.from(listing.join('\0')) : result.data;
      const hash = digest(bytes);
      return {key: result.identity + ':' + hash, hash, bytes, listing};
    } catch (error) {
      if (!(error instanceof Failure) || !['SOURCE_CHANGED', 'SOURCE_UNREADABLE', 'UNSAFE_PATH'].includes(error.code))
        throw error;
      return {key: error.code, error: error.code};
    }
  }

  async function collect<T>(op: 'F' | 'L', path: string, interpret: (data: Buffer, listing?: string[]) => Promise<T>) {
    const first = await observe(op, path);
    const source: Source<T> = {path};
    if (first.error) source.error = first.error;
    if (first.bytes) {
      source.hash = first.hash;
      try {
        source.value = await interpret(first.bytes, first.listing);
      } catch (error) {
        if (
          !(error instanceof Failure) ||
          ![
            'INVALID_TICKET_SOURCE',
            'INVALID_REGISTRY',
            'CHANGE_CONFLICT',
            'SOURCE_UNREADABLE',
            'UNSUPPORTED_SCHEMA',
          ].includes(error.code)
        )
          throw error;
        source.error = error.code;
      }
    }
    const key = first.key;
    rechecks.push(async () => {
      const current = await observe(op, path);
      if (current.key !== key) {
        if (first.listing && current.listing && key.split(':')[0] === current.key.split(':')[0]) {
          const changes = new Set(first.listing);
          for (const name of current.listing) if (!changes.delete(name)) changes.add(name);
          source.changedNames = changes;
          source.plansOnly = [...changes].every((name) => name.endsWith('-plan.md'));
        }
        delete source.value;
        delete source.hash;
        source.error = 'SOURCE_CHANGED';
      }
    });
    return source;
  }
  const raw = new Map<string, Source<void>>();
  return {
    async raw(path: string) {
      // Pending archives can depend on the same main file, including its absence.
      let source = raw.get(path);
      if (!source) {
        source = await collect('F', path, async () => {});
        raw.set(path, source);
      }
      return source;
    },
    file: (path: string, code: Code = 'INVALID_TICKET_SOURCE') =>
      collect('F', path, (data) => decode(path, data, code)),
    list: (path: string) => collect('L', path, async (_, listing) => listing!),
    async verify() {
      for (const recheck of rechecks) await recheck();
    },
  };
}

export type Sources = ReturnType<typeof sources>;
