import { createClient } from '@libsql/client';

let client;

function getClient() {
  if (!client) {
    const url = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL;
    if (!url) {
      throw new Error('TURSO_DATABASE_URL environment variable is not set');
    }
    client = createClient({
      url,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
  }
  return client;
}

/**
 * Tagged-template SQL helper backed by @libsql/client.
 * Converts interpolated values to parameterized `?` placeholders and returns rows.
 */
export default function getDb() {
  const db = getClient();

  return async function sql(strings, ...values) {
    let query = strings[0];
    const args = [];

    for (let i = 0; i < values.length; i++) {
      const val = values[i];
      args.push(val === undefined ? null : val);
      query += '?' + strings[i + 1];
    }

    const result = await db.execute({ sql: query, args });
    return result.rows;
  };
}
