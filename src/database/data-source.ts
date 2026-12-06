import { DataSource } from 'typeorm';
import { dbConfig } from './db.config';

export default new DataSource({
  ...dbConfig,
  entities: ['src/**/*.entity.ts'],
  migrations: ['src/database/migrations/*.ts'],
});