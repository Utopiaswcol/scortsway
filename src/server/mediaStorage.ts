import { createHash, createHmac, randomBytes } from 'node:crypto';

export type MediaDriver = 'inline' | 's3';
export type MediaFolder = 'avatars' | 'gallery' | 'posts' | 'videos' | 'verify' | 'rasca';

export interface MediaUploadInput {
  data: Buffer;
  mime: string;
  folder: MediaFolder;
  ownerId: number;
}

export interface MediaUploadResult {
  url: string;
  key: string;
  driver: MediaDriver;
  mime: string;
  bytes: number;
}

export interface MediaStorage {
  readonly driver: MediaDriver;
  upload(input: MediaUploadInput): Promise<MediaUploadResult>;
  delete(key: string): Promise<void>;
}

const IMAGE_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const VIDEO_MIMES: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

export function maxImageBytes(): number {
  const mb = Number(process.env.SWAY_MEDIA_MAX_IMAGE_MB || 5);
  return Math.max(1, Math.min(25, Number.isFinite(mb) ? mb : 5)) * 1024 * 1024;
}

export function maxVideoBytes(): number {
  const mb = Number(process.env.SWAY_MEDIA_MAX_VIDEO_MB || 25);
  return Math.max(2, Math.min(100, Number.isFinite(mb) ? mb : 25)) * 1024 * 1024;
}

export function validateMediaPayload(
  data: Buffer,
  mime: string,
  allowed: 'image' | 'video' | 'any' = 'any'
): { ok: true; mime: string; ext: string; kind: 'image' | 'video' } | { ok: false; error: string } {
  const normalized = String(mime || '').trim().toLowerCase();
  const isImage = Object.prototype.hasOwnProperty.call(IMAGE_MIMES, normalized);
  const isVideo = Object.prototype.hasOwnProperty.call(VIDEO_MIMES, normalized);

  if (allowed === 'image' && !isImage) {
    return { ok: false, error: 'Formato no permitido. Usa JPEG, PNG o WebP.' };
  }
  if (allowed === 'video' && !isVideo) {
    return { ok: false, error: 'Formato de video no permitido. Usa MP4, WebM o MOV.' };
  }
  if (!isImage && !isVideo) {
    return { ok: false, error: 'Tipo de archivo no soportado. Usa imagen (JPEG/PNG/WebP) o video (MP4/WebM/MOV).' };
  }

  if (!Buffer.isBuffer(data) || data.length < 64) {
    return { ok: false, error: 'El archivo está vacío o dañado.' };
  }

  const limit = isImage ? maxImageBytes() : maxVideoBytes();
  if (data.length > limit) {
    const mb = Math.round(limit / (1024 * 1024));
    return { ok: false, error: `El archivo supera el límite permitido de ${mb} MB.` };
  }

  const ext = isImage ? IMAGE_MIMES[normalized] : VIDEO_MIMES[normalized];
  const canonicalMime = normalized === 'image/jpg' ? 'image/jpeg' : normalized;
  return { ok: true, mime: canonicalMime, ext, kind: isImage ? 'image' : 'video' };
}

export function parseDataUrlMedia(
  dataUrl: string,
  allowed: 'image' | 'video' | 'any' = 'any'
): { ok: true; data: Buffer; mime: string; ext: string; kind: 'image' | 'video' } | { ok: false; error: string } {
  const raw = String(dataUrl || '').trim();
  const match = /^data:([a-z0-9/+.-]+);base64,/i.exec(raw);
  if (!match) {
    return { ok: false, error: 'Formato de archivo inválido (se esperaba data URL base64).' };
  }
  const mime = match[1].toLowerCase();
  const data = Buffer.from(raw.slice(match[0].length), 'base64');
  const check = validateMediaPayload(data, mime, allowed);
  if (check.ok === false) return check;
  return { ok: true, data, mime: check.mime, ext: check.ext, kind: check.kind };
}

function buildObjectKey(folder: MediaFolder, ownerId: number, ext: string): string {
  const stamp = Date.now().toString(36);
  const rand = randomBytes(6).toString('hex');
  return `${folder}/${ownerId}/${stamp}-${rand}.${ext}`;
}

class InlineMediaStorage implements MediaStorage {
  readonly driver: MediaDriver = 'inline';

  async upload(input: MediaUploadInput): Promise<MediaUploadResult> {
    const check = validateMediaPayload(input.data, input.mime, 'any');
    if (check.ok === false) throw new Error(check.error);
    const key = buildObjectKey(input.folder, input.ownerId, check.ext);
    const url = `data:${check.mime};base64,${input.data.toString('base64')}`;
    return {
      url,
      key,
      driver: 'inline',
      mime: check.mime,
      bytes: input.data.length,
    };
  }

  async delete(_key: string): Promise<void> {
    // Inline data URLs are stored directly in SQLite rows; no remote object to delete.
  }
}

interface S3Config {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl: string;
}

function readS3Config(): S3Config | null {
  const endpoint = String(process.env.S3_ENDPOINT || '').trim().replace(/\/+$/, '');
  const bucket = String(process.env.S3_BUCKET || '').trim();
  const accessKeyId = String(process.env.S3_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = String(process.env.S3_SECRET_ACCESS_KEY || '').trim();
  const publicBaseUrl = String(process.env.S3_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
  const region = String(process.env.S3_REGION || 'auto').trim() || 'auto';
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey || !publicBaseUrl) return null;
  return { endpoint, region, bucket, accessKeyId, secretAccessKey, publicBaseUrl };
}

function sha256Hex(payload: Buffer | string): string {
  return createHash('sha256').update(payload).digest('hex');
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac('sha256', key).update(data, 'utf8').digest();
}

function encodeS3Path(pathStr: string): string {
  return pathStr
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

/**
 * Native AWS Signature Version 4 (SigV4) S3 / Cloudflare R2 storage implementation
 * using only `node:crypto` + `fetch` (zero heavy SDK dependencies).
 */
class S3MediaStorage implements MediaStorage {
  readonly driver: MediaDriver = 's3';
  private readonly cfg: S3Config;

  constructor(cfg: S3Config) {
    this.cfg = cfg;
  }

  private signRequest(method: 'PUT' | 'DELETE', key: string, body: Buffer, contentType?: string) {
    const endpointUrl = new URL(this.cfg.endpoint);
    const canonicalUri = `/${encodeS3Path(`${this.cfg.bucket}/${key}`)}`;
    const targetUrl = `${endpointUrl.origin}${canonicalUri}`;

    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const payloadHash = sha256Hex(body);

    const headers: Record<string, string> = {
      host: endpointUrl.host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
    };
    if (contentType) headers['content-type'] = contentType;

    const sortedKeys = Object.keys(headers).sort();
    const canonicalHeaders = sortedKeys.map((k) => `${k}:${headers[k]}\n`).join('');
    const signedHeaders = sortedKeys.join(';');

    const canonicalRequest = [
      method,
      canonicalUri,
      '',
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join('\n');

    const credentialScope = `${dateStamp}/${this.cfg.region}/s3/aws4_request`;
    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join('\n');

    const kDate = hmacSha256(`AWS4${this.cfg.secretAccessKey}`, dateStamp);
    const kRegion = hmacSha256(kDate, this.cfg.region);
    const kService = hmacSha256(kRegion, 's3');
    const kSigning = hmacSha256(kService, 'aws4_request');
    const signature = createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');

    headers.authorization =
      `AWS4-HMAC-SHA256 Credential=${this.cfg.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

    return { targetUrl, headers };
  }

  async upload(input: MediaUploadInput): Promise<MediaUploadResult> {
    const check = validateMediaPayload(input.data, input.mime, 'any');
    if (check.ok === false) throw new Error(check.error);
    const key = buildObjectKey(input.folder, input.ownerId, check.ext);
    const { targetUrl, headers } = this.signRequest('PUT', key, input.data, check.mime);

    const response = await fetch(targetUrl, {
      method: 'PUT',
      headers,
      body: new Uint8Array(input.data),
    });
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(`Error subiendo archivo a S3/R2 (${response.status}): ${text.slice(0, 200)}`);
    }

    return {
      url: `${this.cfg.publicBaseUrl}/${key}`,
      key,
      driver: 's3',
      mime: check.mime,
      bytes: input.data.length,
    };
  }

  async delete(key: string): Promise<void> {
    const cleanKey = String(key || '').replace(/^\/+/, '');
    if (!cleanKey) return;
    const { targetUrl, headers } = this.signRequest('DELETE', cleanKey, Buffer.alloc(0));
    const response = await fetch(targetUrl, { method: 'DELETE', headers });
    if (!response.ok && response.status !== 404) {
      const text = await response.text().catch(() => '');
      throw new Error(`Error eliminando archivo en S3/R2 (${response.status}): ${text.slice(0, 200)}`);
    }
  }
}

let cachedStorage: MediaStorage | null = null;
let warnedMissingS3 = false;

export function getMediaStorage(): MediaStorage {
  if (cachedStorage) return cachedStorage;
  const driver = String(process.env.SWAY_MEDIA_DRIVER || 'inline').trim().toLowerCase();
  if (driver === 's3') {
    const cfg = readS3Config();
    if (cfg) {
      cachedStorage = new S3MediaStorage(cfg);
      return cachedStorage;
    }
    if (!warnedMissingS3) {
      warnedMissingS3 = true;
      console.warn(
        '[sway-media] SWAY_MEDIA_DRIVER=s3 pero faltan credenciales (S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_BASE_URL). Usando driver inline.'
      );
    }
  }
  cachedStorage = new InlineMediaStorage();
  return cachedStorage;
}

export function isTrustedMediaUrl(url: string): boolean {
  const clean = String(url || '').trim();
  const base = String(process.env.S3_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
  if (!base || !clean) return false;
  return clean.startsWith(`${base}/`);
}

/**
 * Helper for gradual migration: when SWAY_MEDIA_DRIVER=s3, uploads base64 data URLs to S3/R2
 * and returns the public URL; when inline, returns the validated data URL as-is.
 */
export async function storeDataUrlIfNeeded(
  dataUrl: string,
  options: { folder: MediaFolder; ownerId: number; allowed?: 'image' | 'video' | 'any' }
): Promise<{ ok: true; url: string; driver: MediaDriver } | { ok: false; error: string }> {
  const parsed = parseDataUrlMedia(dataUrl, options.allowed ?? 'image');
  if (parsed.ok === false) return parsed;
  const storage = getMediaStorage();
  if (storage.driver === 'inline') {
    return { ok: true, url: dataUrl.trim(), driver: 'inline' };
  }
  try {
    const uploaded = await storage.upload({
      data: parsed.data,
      mime: parsed.mime,
      folder: options.folder,
      ownerId: options.ownerId,
    });
    return { ok: true, url: uploaded.url, driver: uploaded.driver };
  } catch (err) {
    console.error('[sway-media] Upload failed', err);
    return { ok: false, error: 'No se pudo subir el archivo multimedia. Intenta de nuevo.' };
  }
}
