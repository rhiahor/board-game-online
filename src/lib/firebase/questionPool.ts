// Keep only candidate IDs between rounds. Recheck the selected document on the
// server so a deleted or disabled question cannot be served from this cache.
export function createQuestionPool<T extends { isActive?: boolean }>(
  list: () => Promise<string[]>,
  read: (id: string) => Promise<T | undefined>,
) {
  let ids: string[] = [];
  let expires = 0;
  let pending: Promise<void> | undefined;

  async function refresh() {
    ids = await list();
    expires = Date.now() + 5 * 60_000;
  }

  return async function pick(): Promise<T | null> {
    for (let pass = 0; pass < 2; pass++) {
      if (pass || Date.now() >= expires || !ids.length) {
        pending ??= refresh().finally(() => { pending = undefined; });
        await pending;
      }
      if (!ids.length) return null;
      const id = ids[Math.floor(Math.random() * ids.length)];
      const question = await read(id);
      if (question && (question.isActive === undefined || question.isActive === true)) return question;
      // The pool changed. Rebuild once, including newly enabled questions.
      expires = 0;
    }
    return null;
  };
}
