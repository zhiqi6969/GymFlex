const crypto = require('node:crypto');
function centsToSGD(cents) { return `S$${(Number(cents) / 100).toFixed(2)}`; }
function isPositiveId(v) { return /^[1-9]\d*$/.test(String(v)) && Number.isSafeInteger(Number(v)); }
function validEmail(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value)) && String(value).length<=191; }
function validPassword(value) { return typeof value === 'string' && value.length>=10 && value.length<=128; }
function makeEventKey(prefix) { return `${prefix}-${crypto.randomUUID()}`; }
function dateLabel(date) { return date ? new Date(date).toLocaleString('en-SG', {timeZone:'Asia/Singapore',dateStyle:'medium',timeStyle:'short'}) : '—'; }
module.exports={centsToSGD,isPositiveId,validEmail,validPassword,makeEventKey,dateLabel};
