// Shared PIN hashing utility using bcryptjs (pure JS, compatible with React Native Hermes
// and the verifyChildPin Cloud Function's bcrypt.compare).

import bcrypt from 'bcryptjs';

const BCRYPT_ROUNDS = 10;

// Ensure bcryptjs has a PRNG fallback in React Native environments where crypto.getRandomValues
// may not be globally installed.
bcrypt.setRandomFallback((len: number): number[] => {
  const bytes: number[] = [];
  for (let i = 0; i < len; i++) {
    bytes.push(Math.floor(Math.random() * 256));
  }
  return bytes;
});

/**
 * Hashes a 4-digit child PIN using bcryptjs.
 * Produces standard $2a$10$... hashes verifiable by bcrypt/bcryptjs in Cloud Functions.
 */
export async function hashPin(pin: string): Promise<string> {
  const salt = await bcrypt.genSalt(BCRYPT_ROUNDS);
  return bcrypt.hash(pin, salt);
}
