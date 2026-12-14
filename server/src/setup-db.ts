import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import mysql from 'mysql2/promise'

const sql = fs.readFileSync(path.resolve(process.cwd(),'../schema.sql'), 'utf-8')

const options: mysql.ConnectionOptions = {
     host: process.env.DB_HOST ?? '127.0.0.1',
     user: process.env.DB_USER ??'root',
     port: 3306,
    ...(process.env.DB_PASSWORD !== undefined && { password: process.env.DB_PASSWORD }),
     multipleStatements: true,
}

// const conn = await mysql.createConnection({
//     host: process.env.DB_HOST ?? '127.0.0.1',
//     user: process.env.DB_USER ??'root',
//     port: 3306,
//     password: process.env.DB_PASSWORD,
//     multipleStatements: true,
// })
const conn = await mysql.createConnection(options)

try {
    await conn.query('DROP DATABASE IF EXISTS notification_system')
    await conn.query(sql)
    const [tables] = await conn.query("SHOW TABLES FROM notification_system")
    console.log("Tables created:", (tables as any[]).map(t => Object.values(t)[0]).join(", "))
    
} catch (err: any) {
    console.error(err.message)
} finally {
    await conn.end()
}