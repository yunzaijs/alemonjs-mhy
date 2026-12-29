export const iconPattern = /^icon\/(skill|item)\/[a-zA-Z0-9_]+\.png$/;
export const facePattern = /^face\/[^/\\:]+\.webp$/u;

// 旧版星铁包有部分 .webp 实为 PNG，保留原始字节并按文件头设置 MIME。
export function materialFormat(data: Buffer, icons: boolean, hd = false) {
  if (data.length < 24 || data.length > (hd ? 24 : 8) * 1024 * 1024) {
    return;
  }
  if (data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') {
    // 部分官方 PNG 在 IEND 后带有附加信息，保留原始字节。
    if (data.toString('ascii', 12, 16) !== 'IHDR' || !data.includes(Buffer.from('0000000049454e44ae426082', 'hex'), 24)) return;

    return 'png';
  }
  if (!icons && ['GIF87a', 'GIF89a'].includes(data.toString('ascii', 0, 6))) {
    return 'gif';
  }
  if (!icons && data.readUInt16BE(0) === 0xffd8 && data.readUInt16BE(data.length - 2) === 0xffd9) {
    return 'jpeg';
  }
  if (!icons && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') {
    if (data.readUInt32LE(4) + 8 !== data.length) return;

    return 'webp';
  }
}

export const blobPattern = /^files\/[a-f0-9]{64}$/;
export function parseCatalog(data: Buffer) {
  const rows = JSON.parse(data.toString('utf8')) as Record<string, string>;

  if (
    !rows ||
    typeof rows !== 'object' ||
    Array.isArray(rows) ||
    !Object.keys(rows).length ||
    Object.entries(rows).some(([k, v]) => !/^(gs|sr|zzz|bh3|hyg|hna|nxx)\|[a-zA-Z0-9]+\|/.test(k) || typeof v !== 'string' || !blobPattern.test(v))
  ) {
    throw Error('素材索引无效');
  }

  return rows;
}
