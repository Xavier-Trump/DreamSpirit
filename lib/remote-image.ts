import { lookup as resolveAddress } from "node:dns";
import { get } from "node:https";
import { BlockList, isIPv4 } from "node:net";

// Provider URLs are untrusted. Resolve once, allow only public IPv4 destinations,
// and use that same address for the TLS connection. Never forward the API key.
const blocked = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
  ["203.0.113.0", 24], ["224.0.0.0", 3]
] as const) {
  blocked.addSubnet(network, prefix);
}

export function downloadCover(url: URL, byteLimit: number): Promise<Buffer | null> {
  if (url.protocol !== "https:" || url.port || url.username || url.password ||
      url.hostname.startsWith("[") || isIPv4(url.hostname)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const request = get(url, {
      agent: false,
      family: 4,
      signal: AbortSignal.timeout(12_000),
      lookup(hostname, _options, callback) {
        resolveAddress(hostname, 4, (error, address) => {
          if (error || blocked.check(address)) {
            callback(error ?? new Error("Private image address"), "", 4);
            return;
          }
          callback(null, address, 4);
        });
      }
    }, (response) => {
      if (response.statusCode !== 200 || Number(response.headers["content-length"]) > byteLimit) {
        response.destroy();
        resolve(null);
        return;
      }
      const chunks: Buffer[] = [];
      let size = 0;
      response.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > byteLimit) {
          response.destroy();
          resolve(null);
          return;
        }
        chunks.push(chunk);
      });
      response.on("end", () => resolve(response.complete ? Buffer.concat(chunks) : null));
      response.on("error", () => resolve(null));
    });
    request.on("error", () => resolve(null));
  });
}
