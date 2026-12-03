import { spawn, type ChildProcess } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import type { MirrorState } from "./shared/types";
export type { MirrorState } from "./shared/types";

interface MirrorOptions {
  executable: string;
  adb: string;
  serverPath?: string;
}

interface MirrorSession {
  child: ChildProcess;
  started: Promise<void>;
  stopping: boolean;
}

export function findScrcpy(
  resourcesPath?: string,
): MirrorOptions["executable"] {
  const candidates = [
    process.env.SCRCPY_PATH,
    resourcesPath && path.join(resourcesPath, "scrcpy", "scrcpy"),
    "/opt/homebrew/bin/scrcpy",
    "/usr/local/bin/scrcpy",
  ].filter((value): value is string => Boolean(value));
  return (
    candidates.find((candidate) => {
      try {
        fs.accessSync(candidate, fs.constants.X_OK);
        return true;
      } catch {
        return false;
      }
    }) || "scrcpy"
  );
}

export class MirrorManager {
  private readonly sessions = new Map<string, MirrorSession>();

  constructor(
    private readonly options: MirrorOptions,
    private readonly notify: (state: MirrorState) => void,
  ) {}

  isActive(serial: string): boolean {
    return this.sessions.has(serial);
  }

  start(serial: string): Promise<void> {
    if (!serial || serial.startsWith("-"))
      return Promise.reject(new Error("设备标识无效"));
    const existing = this.sessions.get(serial);
    if (existing) return existing.started;

    const env: NodeJS.ProcessEnv = { ...process.env, ADB: this.options.adb };
    if (this.options.serverPath)
      env.SCRCPY_SERVER_PATH = this.options.serverPath;
    const child = spawn(this.options.executable, ["--serial", serial], {
      env,
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr = (stderr + chunk.toString("utf8")).slice(-4000);
    });
    let resolveStart!: () => void;
    let rejectStart!: (error: Error) => void;
    const started = new Promise<void>((resolve, reject) => {
      resolveStart = resolve;
      rejectStart = reject;
    });
    const session: MirrorSession = { child, started, stopping: false };
    this.sessions.set(serial, session);
    let didStart = false;
    child.once("spawn", () => {
      didStart = true;
      this.notify({ serial, active: true });
      resolveStart();
    });
    child.once("error", (error) => {
      if (this.sessions.get(serial) !== session) return;
      this.sessions.delete(serial);
      const message = `无法启动设备镜像：${error.message}`;
      if (didStart) this.notify({ serial, active: false, error: message });
      else rejectStart(new Error(message));
    });
    child.once("close", (code) => {
      if (this.sessions.get(serial) !== session) return;
      this.sessions.delete(serial);
      if (!didStart) return;
      const error =
        !session.stopping && code !== 0
          ? `设备镜像已退出${stderr.trim() ? `：${stderr.trim()}` : "，请检查设备连接和 USB 调试。"}`
          : undefined;
      this.notify({ serial, active: false, error });
    });
    return started;
  }

  stop(serial: string): void {
    const session = this.sessions.get(serial);
    if (!session || session.stopping) return;
    session.stopping = true;
    session.child.kill();
  }

  stopAll(): void {
    for (const serial of this.sessions.keys()) this.stop(serial);
  }
}
