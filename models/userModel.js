const db=require('../config/db');
async function byEmail(email){const [r]=await db.query('SELECT * FROM users WHERE email=? LIMIT 1',[email]);return r[0]||null;}
async function create(name,email,passwordHash){const [r]=await db.query('INSERT INTO users (name,email,password_hash) VALUES (?,?,?)',[name,email,passwordHash]);return r.insertId;}
module.exports={byEmail,create};
