// Pure client-side Web Crypto and IndexedDB helper functions for Decentralized Identity (DID)
// and cryptographic patent signing / verification / cosine similarity checks.

export async function getOrCreateKeyPair(): Promise<CryptoKeyPair> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("Web5KeyStore", 1);
    request.onupgradeneeded = (e: any) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("keys")) {
        db.createObjectStore("keys");
      }
    };
    request.onsuccess = (e: any) => {
      const db = e.target.result;
      const tx = db.transaction("keys", "readwrite");
      const store = tx.objectStore("keys");
      
      const getReq = store.get("signingKey");
      getReq.onsuccess = async () => {
        if (getReq.result) {
          resolve(getReq.result);
        } else {
          try {
            const keyPair = await window.crypto.subtle.generateKey(
              { name: "ECDSA", namedCurve: "P-256" },
              true,
              ["sign", "verify"]
            );
            const putTx = db.transaction("keys", "readwrite");
            putTx.objectStore("keys").put(keyPair, "signingKey");
            putTx.oncomplete = () => resolve(keyPair);
          } catch (err) {
            reject(err);
          }
        }
      };
      getReq.onerror = (err) => reject(err);
    };
    request.onerror = (err) => reject(err);
  });
}

export async function saveKeyPair(keyPair: CryptoKeyPair): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("Web5KeyStore", 1);
    request.onupgradeneeded = (e: any) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("keys")) {
        db.createObjectStore("keys");
      }
    };
    request.onsuccess = (e: any) => {
      const db = e.target.result;
      const tx = db.transaction("keys", "readwrite");
      const store = tx.objectStore("keys");
      const putReq = store.put(keyPair, "signingKey");
      putReq.onsuccess = () => resolve();
      putReq.onerror = (err) => reject(err);
    };
    request.onerror = (err) => reject(err);
  });
}

export async function exportPublicKeyToPem(publicKey: CryptoKey): Promise<string> {
  const spki = await window.crypto.subtle.exportKey("spki", publicKey);
  const array = Array.from(new Uint8Array(spki));
  const binary = array.map(b => String.fromCharCode(b)).join("");
  const base64 = window.btoa(binary);
  const chunks = base64.match(/.{1,64}/g);
  return `-----BEGIN PUBLIC KEY-----\n${chunks ? chunks.join("\n") : base64}\n-----END PUBLIC KEY-----`;
}

export async function exportPrivateKeyToPem(privateKey: CryptoKey): Promise<string> {
  const pkcs8 = await window.crypto.subtle.exportKey("pkcs8", privateKey);
  const array = Array.from(new Uint8Array(pkcs8));
  const binary = array.map(b => String.fromCharCode(b)).join("");
  const base64 = window.btoa(binary);
  const chunks = base64.match(/.{1,64}/g);
  return `-----BEGIN PRIVATE KEY-----\n${chunks ? chunks.join("\n") : base64}\n-----END PRIVATE KEY-----`;
}

export async function importPublicKeyFromPem(pem: string): Promise<CryptoKey> {
  const pemHeader = "-----BEGIN PUBLIC KEY-----";
  const pemFooter = "-----END PUBLIC KEY-----";
  const pemContents = pem
    .replace(pemHeader, "")
    .replace(pemFooter, "")
    .replace(/\s/g, "");

  const binaryDerString = window.atob(pemContents);
  const len = binaryDerString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryDerString.charCodeAt(i);
  }

  return await window.crypto.subtle.importKey(
    "spki",
    bytes.buffer,
    {
      name: "ECDSA",
      namedCurve: "P-256"
    },
    true,
    ["verify"]
  );
}

export async function importPrivateKeyFromPem(pem: string): Promise<CryptoKey> {
  const pemHeader = "-----BEGIN PRIVATE KEY-----";
  const pemFooter = "-----END PRIVATE KEY-----";
  const pemContents = pem
    .replace(pemHeader, "")
    .replace(pemFooter, "")
    .replace(/\s/g, "");

  const binaryDerString = window.atob(pemContents);
  const len = binaryDerString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryDerString.charCodeAt(i);
  }

  return await window.crypto.subtle.importKey(
    "pkcs8",
    bytes.buffer,
    {
      name: "ECDSA",
      namedCurve: "P-256"
    },
    true,
    ["sign"]
  );
}

export async function signPayload(privateKey: CryptoKey, payloadStr: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(payloadStr);
  const signature = await window.crypto.subtle.sign(
    { name: "ECDSA", hash: { name: "SHA-256" } },
    privateKey,
    data
  );
  const array = new Uint8Array(signature);
  return Array.from(array, byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function verifySignature(publicKeyPem: string, payloadStr: string, signatureHex: string): Promise<boolean> {
  try {
    const publicKey = await importPublicKeyFromPem(publicKeyPem);
    const encoder = new TextEncoder();
    const data = encoder.encode(payloadStr);
    const sigBytes = new Uint8Array(signatureHex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
    return await window.crypto.subtle.verify(
      { name: "ECDSA", hash: { name: "SHA-256" } },
      publicKey,
      sigBytes,
      data
    );
  } catch (err) {
    console.error("Signature verification error:", err);
    return false;
  }
}

// Token-based Cosine Similarity metric to check for duplicate ideas
export function calculateCosineSimilarity(str1: string, str2: string): number {
  const getWords = (str: string) => {
    return str
      .toLowerCase()
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, "")
      .split(/\s+/)
      .filter(w => w.length > 0);
  };

  const words1 = getWords(str1);
  const words2 = getWords(str2);

  if (words1.length === 0 || words2.length === 0) return 0;

  const allWords = new Set([...words1, ...words2]);

  const freq1: Record<string, number> = {};
  const freq2: Record<string, number> = {};

  allWords.forEach(word => {
    freq1[word] = 0;
    freq2[word] = 0;
  });

  words1.forEach(word => freq1[word]++);
  words2.forEach(word => freq2[word]++);

  let dotProduct = 0;
  let norm1 = 0;
  let norm2 = 0;

  allWords.forEach(word => {
    const v1 = freq1[word];
    const v2 = freq2[word];
    dotProduct += v1 * v2;
    norm1 += v1 * v1;
    norm2 += v2 * v2;
  });

  if (norm1 === 0 || norm2 === 0) return 0;
  return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
}
