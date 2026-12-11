// One Image: The Fridge at 3 A.M.
// Copies the entry image (entry.png, shipped in this repo) to /output/entry.png
// and validates it against the competition gate before writing:
//   - must be a whole PNG (magic bytes + IHDR chunk present)
//   - must be at most 1,048,576 bytes
//   - must be at most 1024 x 1024 pixels
// Uses only Node built-ins; no dependencies.

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_BYTES = 1_048_576;
const MAX_DIMENSION = 1024;
const SOURCE_PATH = join(import.meta.dirname, "entry.png");
const OUTPUT_PATH = "/output/entry.png";

function fail(message: string): never {
  throw new Error(`[entry] ${message}`);
}

function readEntryImage(): Buffer {
  if (!existsSync(SOURCE_PATH)) {
    fail(`entry.png not found at ${SOURCE_PATH}`);
  }
  return readFileSync(SOURCE_PATH);
}

function parsePngDimensions(data: Buffer): { width: number; height: number } {
  if (data.length < 33 || !data.subarray(0, 8).equals(PNG_MAGIC)) {
    fail("entry.png is not a valid PNG (bad magic bytes)");
  }
  // The IHDR chunk follows the 8-byte signature: 4-byte length, "IHDR",
  // then width (4 bytes BE) and height (4 bytes BE).
  const chunkType = data.subarray(12, 16).toString("ascii");
  if (chunkType !== "IHDR") {
    fail(`entry.png has no IHDR chunk (found ${chunkType})`);
  }
  return {
    width: data.readUInt32BE(16),
    height: data.readUInt32BE(20),
  };
}

function validateImage(data: Buffer): { width: number; height: number } {
  if (data.length > MAX_BYTES) {
    fail(
      `entry.png is ${data.length.toLocaleString()} bytes, over the ` +
        `${MAX_BYTES.toLocaleString()} byte cap`,
    );
  }
  const { width, height } = parsePngDimensions(data);
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    fail(
      `entry.png is ${width}x${height}, over the ` +
        `${MAX_DIMENSION}x${MAX_DIMENSION} pixel cap`,
    );
  }
  return { width, height };
}

function writeOutput(data: Buffer): void {
  mkdirSync("/output", { recursive: true });
  copyFileSync(SOURCE_PATH, OUTPUT_PATH);
  const written = statSync(OUTPUT_PATH);
  if (written.size !== data.length) {
    fail(`wrote ${written.size} bytes but entry.png has ${data.length}`);
  }
}

function main(): void {
  const data = readEntryImage();
  const { width, height } = validateImage(data);
  writeOutput(data);
  console.log(`Wrote ${OUTPUT_PATH}`);
  console.log(`Dimensions: ${width}x${height}`);
  console.log(`Size: ${data.length.toLocaleString()} bytes (cap ${MAX_BYTES.toLocaleString()})`);
}

main();
