#!/usr/bin/env node
/**
 * Generates a one-time Exam Mode unlock code to email to a student after payment.
 *
 *   node scripts/generate-unlock-code.js student@email.com
 *
 * Then add it in Firebase Console → Firestore → collection "unlockCodes"
 * (see docs/exam-mode-setup.md). No packages needed.
 */
const crypto = require('crypto');

// No 0/O, 1/I/L so codes are easy to read and type.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function randomCode(length = 12) {
  let out = '';
  while (out.length < length) {
    const byte = crypto.randomBytes(1)[0];
    // Rejection sampling keeps every character equally likely.
    if (byte < 256 - (256 % ALPHABET.length)) out += ALPHABET[byte % ALPHABET.length];
  }
  return out;
}

const email = (process.argv[2] || '').trim().toLowerCase();
const code = randomCode();
const pretty = code.match(/.{1,4}/g).join('-');

console.log('\nExam Mode unlock code\n');
console.log(`  Send to the student:  ${pretty}`);
console.log('\nAdd it in Firebase Console → Firestore → collection "unlockCodes":');
console.log(`  Document ID:  ${code}`);
console.log('  Fields:');
console.log('    status     (string)  unused');
if (email) {
  console.log(`    email      (string)  ${email}`);
} else {
  console.log('    email      (string)  <student account email>   (recommended: only that account can use it)');
}
console.log('');
