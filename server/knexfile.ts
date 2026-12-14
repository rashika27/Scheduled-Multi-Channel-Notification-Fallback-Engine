import type { Knex } from "knex";
import dotenv from 'dotenv';

// Update with your config settings.

const config: { [key: string]: Knex.Config } = {
  development: {
    client: "mysql2",
    connection: {
      host:'127.0.0.1',
      port: 3306,
      user:'root',
      password: process.env.DB_PASSWORD,
      database: 'notification_system',
  } as Knex.Config,
   pool: {
      min: 2,
      max: 10
    }
},

  staging: {
    client: "postgresql",
    connection: {
      database: "my_db",
      user: "username",
      password: "password"
    },
    pool: {
      min: 2,
      max: 10
    },
    migrations: {
      tableName: "knex_migrations"
    }
  },

  production: {
    client: "postgresql",
    connection: {
      database: "my_db",
      user: "username",
      password: "password"
    },
    pool: {
      min: 2,
      max: 10
    },
    migrations: {
      tableName: "knex_migrations"
    }
  }

};

export default config;
