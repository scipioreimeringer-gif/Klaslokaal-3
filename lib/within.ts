/** v232: do not let a learner wait for something that is only nice to have: after `ms` the exercises go on without it. */
export function within<T>(p: Promise<T>, ms: number, otherwise: T): Promise<T> { let id: ReturnType<typeof setTimeout>;
  return Promise.race([p, new Promise<T>(ok => { id = setTimeout(() => ok(otherwise), ms); })]).finally(() => clearTimeout(id)); }
