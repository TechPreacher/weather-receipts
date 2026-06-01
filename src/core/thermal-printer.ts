import { createConnection } from "net";
import { exec } from "child_process";
import { promisify } from "util";
import { writeFile, unlink } from "fs/promises";
import { join as pathJoin } from "path";
import { tmpdir } from "os";
import type { PrinterModel } from "../types/config.js";
import { encodeCp437 } from "../utils/cp437.js";

const execAsync = promisify(exec);

export const WIDTH = 40;
const LEFT_MARGIN_DOTS = 12;

const EPSON_VENDOR_ID = 0x04b8;

const PRODUCT_IDS: Record<PrinterModel, number> = {
  t88v: 0x0202,
  t88vii: 0x0e28,
};

const DEFAULT_PRINTER_MODEL: PrinterModel = "t88v";

const ESC = 0x1b;
const GS = 0x1d;
const LF = 0x0a;

export class EscPosBuilder {
  private chunks: Buffer[] = [];

  raw(...bytes: number[]): this {
    this.chunks.push(Buffer.from(bytes));
    return this;
  }

  text(s: string): this {
    this.chunks.push(encodeCp437(s));
    return this;
  }

  line(s = ""): this {
    return this.text(s).raw(LF);
  }

  init(): this {
    return this.raw(ESC, 0x40);
  }

  /**
   * ESC t n — select character code table.
   *   n = 0  → PC437 (USA, default for Epson TM-T88-series)
   *   n = 16 → WPC1252
   *   n = 19 → PC858
   * We encode strings to PC437 in `text()`, so pin the printer to it.
   */
  selectCodePage(n: number): this {
    return this.raw(ESC, 0x74, n);
  }

  leftMargin(dots: number): this {
    return this.raw(GS, 0x4c, dots & 0xff, (dots >> 8) & 0xff);
  }

  bold(on: boolean): this {
    return this.raw(ESC, 0x45, on ? 1 : 0);
  }

  align(mode: "left" | "center" | "right"): this {
    const n = mode === "left" ? 0 : mode === "center" ? 1 : 2;
    return this.raw(ESC, 0x61, n);
  }

  printMode(n: number): this {
    return this.raw(ESC, 0x21, n);
  }

  doubleSize(): this {
    return this.printMode(0x30);
  }

  doubleHeight(): this {
    return this.printMode(0x10);
  }

  normalSize(): this {
    return this.printMode(0x00);
  }

  drawLine(char = "="): this {
    return this.line(char.repeat(WIDTH));
  }

  leftRight(left: string, right: string): this {
    const gap = WIDTH - left.length - right.length;
    if (gap < 1) {
      return this.line(`${left} ${right}`);
    }
    return this.line(`${left}${" ".repeat(gap)}${right}`);
  }

  partialCut(): this {
    return this.raw(GS, 0x56, 0x42, 3);
  }

  build(): Buffer {
    return Buffer.concat(this.chunks);
  }
}

export function newBuilder(): EscPosBuilder {
  const b = new EscPosBuilder();
  b.init();
  b.selectCodePage(0); // PC437
  b.leftMargin(LEFT_MARGIN_DOTS);
  return b;
}

export class ThermalPrinter {
  async print(
    buffer: Buffer,
    printerInterface: string,
    printerModel: PrinterModel = DEFAULT_PRINTER_MODEL,
  ): Promise<void> {
    if (printerInterface.startsWith("tcp://")) {
      await this.sendViaTcp(buffer, printerInterface);
    } else if (
      printerInterface === "usb" ||
      printerInterface.startsWith("usb:")
    ) {
      await this.sendViaUsb(buffer, printerInterface, printerModel);
    } else {
      await this.sendViaCups(buffer, printerInterface);
    }
  }

  private sendViaTcp(buffer: Buffer, address: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const url = new URL(address);
      const host = url.hostname;
      const port = parseInt(url.port || "9100", 10);

      const socket = createConnection({ host, port }, () => {
        socket.end(buffer, () => {
          resolve();
        });
      });

      socket.on("error", (err) => {
        reject(new Error(`TCP printer connection failed: ${err.message}`));
      });
    });
  }

  private async sendViaUsb(
    buffer: Buffer,
    spec: string,
    model: PrinterModel,
  ): Promise<void> {
    const { findByIds, getDeviceList, OutEndpoint } = await import("usb");

    let vid = EPSON_VENDOR_ID;
    let pid = PRODUCT_IDS[model];

    if (spec.startsWith("usb:")) {
      const parts = spec.split(":");
      if (parts.length >= 3) {
        vid = parseInt(parts[1], 16);
        pid = parseInt(parts[2], 16);
      }
    }

    const device = findByIds(vid, pid);
    if (!device) {
      const devices = getDeviceList();
      const summary = devices
        .slice(0, 10)
        .map(
          (d) =>
            `  ${d.deviceDescriptor.idVendor.toString(16)}:${d.deviceDescriptor.idProduct.toString(16)}`,
        )
        .join("\n");

      throw new Error(
        `USB printer not found (looking for ${vid.toString(16)}:${pid.toString(16)}).\n` +
          `Visible USB devices:\n${summary || "  (none)"}`,
      );
    }

    device.open();

    try {
      const iface = device.interface(0);

      if (iface.isKernelDriverActive()) {
        iface.detachKernelDriver();
      }

      iface.claim();

      const outEndpoint = iface.endpoints.find(
        (ep): ep is InstanceType<typeof OutEndpoint> =>
          ep instanceof OutEndpoint,
      );

      if (!outEndpoint) {
        throw new Error(
          "No OUT endpoint found on USB interface 0. " +
            `Endpoints: ${iface.endpoints.map((e) => `${e.address} (${e.direction})`).join(", ")}`,
        );
      }

      await outEndpoint.transferAsync(buffer);

      await iface.releaseAsync();
    } finally {
      device.close();
    }
  }

  private async sendViaCups(
    buffer: Buffer,
    printerName: string,
  ): Promise<void> {
    try {
      await execAsync(`lpstat -p "${printerName}"`);
    } catch {
      let available = "";
      try {
        const { stdout } = await execAsync("lpstat -p");
        const names = stdout
          .split("\n")
          .filter((l) => l.startsWith("printer "))
          .map((l) => l.split(" ")[1]);
        if (names.length > 0) {
          available = `\nAvailable printers: ${names.join(", ")}`;
        }
      } catch {
        // lpstat itself failed — no CUPS printers at all
      }

      throw new Error(
        `Printer "${printerName}" not found in CUPS.${available || "\nNo printers configured."}`,
      );
    }

    const tmpFile = pathJoin(tmpdir(), `weather-receipt-${Date.now()}.bin`);

    try {
      await writeFile(tmpFile, buffer);
      await execAsync(`lp -d "${printerName}" -o raw "${tmpFile}"`);
    } finally {
      try {
        await unlink(tmpFile);
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}
