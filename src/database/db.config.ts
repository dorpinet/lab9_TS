import type { DataSourceOptions } from 'typeorm';

export const dbConfig = {
  type: 'postgres',
  host: '127.0.0.1',
  port: 5433,
  username: 'nest_user',
  password: 'nest_password',
  database: 'store_db',
  synchronize: false,
} satisfies DataSourceOptions;