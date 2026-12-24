import React, { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { api } from "./api";
export default function Scanner({ event, load, count }) {
  const reader = useRef(),
    pending = useRef(false),
    [message, M] = useState(""),
    [active, A] = useState(false);
  const target = "scanner-" + event;
  useEffect(() => {
    const scanner = new Html5Qrcode(target);
    reader.current = scanner;
    return () => {
      reader.current = null;
      if (scanner.isScanning) scanner.stop().catch(() => {});
    };
  }, []);
  async function stop() {
    const scanner = reader.current;
    if (scanner?.isScanning) await scanner.stop();
    A(false);
  }
  async function scan(passId) {
    if (pending.current) return;
    pending.current = true;
    try {
      await stop();
      const data = await api("/admin/checkin/" + event, "POST", { passId });
      M(
        "Checked in · " +
          data.student +
          " · " +
          data.college +
          " · #" +
          data.registration +
          " · " +
          data.checkedIn.replace("T", " ").slice(0, 19) +
          " IST",
      );
      await load();
    } catch (e) {
      M(e.message);
    } finally {
      pending.current = false;
    }
  }
  async function start() {
    const scanner = reader.current;
    try {
      A(true);
      M("Allow camera access and center the code.");
      await scanner.start({ facingMode: "environment" }, { fps: 8 }, scan);
      if (!reader.current) await scanner.stop();
    } catch (e) {
      A(false);
      M(
        "Camera unavailable. Allow camera access on HTTPS or localhost, or upload a QR image.",
      );
    }
  }
  async function file(ev) {
    const input = ev.target,
      f = input.files[0];
    if (!f) return;
    try {
      await stop();
      await scan(await reader.current.scanFile(f, true));
    } catch {
      M("No readable QR code in this image.");
    } finally {
      input.value = "";
    }
  }
  return (
    <article className="box">
      <h3>{count} checked in</h3>
      <div id={target} className="reader" />
      <div className="row">
        <button disabled={active} onClick={start}>
          Start camera
        </button>
        <button disabled={!active} onClick={stop}>
          Stop
        </button>
        <label>
          Scan QR image
          <input type="file" accept="image/*" onChange={file} />
        </label>
      </div>
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          scan(ev.target.pass.value.trim());
          ev.target.reset();
        }}
      >
        <label>
          Manual pass ID
          <input name="pass" required />
        </label>
        <button>Check in</button>
      </form>
      <b role="status">{message}</b>
      <h3>Attendance history</h3>
    </article>
  );
}
