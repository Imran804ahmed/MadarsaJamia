// import mysql from 'mysql2/promise';

// let connection;

// export const createConnection = async () => {
//     if (!connection) {
//         connection = await mysql.createConnection({
//             host: process.env.DATABASE_HOST,
//             user: process.env.DATABASE_USER,
//             password: process.env.DATABASE_PASSWORD,
//             database: process.env.DATABASE_NAME, // ❗ use "database" not "name"
//         });
//     }
//     return connection;
// };

import mysql from 'mysql2/promise';

let pool = null; // Make sure it's initialized to null, not undefined

export const createConnection = async () => {
    console.log("process.env.DATABASE_NAME in db",process.env.DATABASE_NAME)
    if (!pool) {
        pool = mysql.createPool({
            host: process.env.DATABASE_HOST,
            user: process.env.DATABASE_USER,
            password: process.env.DATABASE_PASSWORD,
            database: process.env.DATABASE_NAME,
            waitForConnections: true,
            connectionLimit: 10,  // Adjust based on your needs
            queueLimit: 0,  // No limit on connection queue
        });
    }
    return pool;
};

