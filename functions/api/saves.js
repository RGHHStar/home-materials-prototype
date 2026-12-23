import { accountSaves } from "../_saves.mjs";
export async function onRequest({ request, env }) {
  const session = env.FEEDBACK_DB?.withSession("first-primary");
  return accountSaves(request, {
    async query(sql, params) {
      const result = await session
        .prepare(sql)
        .bind(...params)
        .all();
      if (!result.success) throw Error();
      return result.results;
    },
  });
}
