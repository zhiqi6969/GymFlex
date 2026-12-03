require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
(async()=>{
  const email=String(process.env.ADMIN_EMAIL||'').trim().toLowerCase();
  const password=process.env.ADMIN_PASSWORD;
  const name=String(process.env.ADMIN_NAME||'GymFlex Administrator').trim();
  if (!email.includes('@') || !password || password.length < 12) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (>=12 characters) temporarily in .env.');
  const [existing] = await pool.query('SELECT id FROM users WHERE email=?',[email]);
  if (existing.length) throw new Error('Account already exists. Not changing roles or passwords automatically.');
  await pool.query('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)',[name,email,await bcrypt.hash(password,12),'admin']);
  console.log('Administrator account created for',email,'(password not shown). Remove ADMIN_PASSWORD from .env afterward.');
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>pool.end());
