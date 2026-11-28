import nacl from 'tweetnacl'
import { encodeBase64, decodeBase64, encodeUTF8, decodeUTF8 } from 'tweetnacl-util'

// Key is 32 bytes derived from WORKER_SECRET env var
function getKey(): Uint8Array {
  const secret = process.env.WORKER_SECRET
  if (!secret) throw new Error('WORKER_SECRET env var is required')
  const encoded = decodeUTF8(secret.padEnd(32, '0').slice(0, 32))
  return encoded
}

export function encrypt(plaintext: string): string {
  const key = getKey()
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength)
  const msg = decodeUTF8(plaintext)         // string → Uint8Array
  const box = nacl.secretbox(msg, nonce, key)
  const full = new Uint8Array(nonce.length + box.length)
  full.set(nonce)
  full.set(box, nonce.length)
  return encodeBase64(full)                 // Uint8Array → string
}

export function decrypt(ciphertext: string): string {
  const key = getKey()
  const full = decodeBase64(ciphertext)     // string → Uint8Array
  const nonce = full.slice(0, nacl.secretbox.nonceLength)
  const box = full.slice(nacl.secretbox.nonceLength)
  const msg = nacl.secretbox.open(box, nonce, key)
  if (!msg) throw new Error('Decryption failed — wrong key or corrupted data')
  return encodeUTF8(msg)                    // Uint8Array → string
}
