"use client";

import { useMemo, useState } from "react";

export default function Home() {
  const [frame, setFrame] = useState<File | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  const apiBase = process.env.NEXT_PUBLIC_API_BASE;

  const frameUrl = useMemo(() => (frame ? URL.createObjectURL(frame) : ""), [frame]);
  const fileUrls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);

  async function onProcess() {
    setError("");
    if (!frame) return setError("Vui lòng chọn ảnh khung (frame).");
    if (files.length === 0) return setError("Vui lòng chọn ít nhất 1 ảnh sản phẩm.");

    setLoading(true);
    try {
      const form = new FormData();
      files.forEach((f) => form.append("files", f));
      form.append("frame", frame);

      const res = await fetch(`${apiBase}/api/process-images`, {
        method: "POST",
        body: form,
      });

      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || "Upload failed");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = "shopee_images.zip";
      a.click();

      window.URL.revokeObjectURL(url);
    } catch (e: any) {
      setError(e?.message ?? "Có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 1000, margin: "0 auto", padding: 24, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 28, fontWeight: 700 }}>Gắn khung ảnh Shopee (hàng loạt)</h1>
      <p style={{ color: "#555" }}>
        Upload nhiều ảnh sản phẩm + 1 ảnh khung → tải về file ZIP đã xử lý.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 16 }}>
        <div style={{ border: "1px solid #ddd", borderRadius: 12, padding: 16 }}>
          <h2 style={{ fontSize: 18, fontWeight: 600 }}>1) Chọn khung (Frame)</h2>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setFrame(e.target.files?.[0] ?? null)}
          />
          {frame && (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 12, color: "#666" }}>{frame.name}</div>
              {/* preview */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={frameUrl}
                alt="Frame preview"
                style={{ marginTop: 8, width: "100%", maxWidth: 320, borderRadius: 12, border: "1px solid #eee" }}
              />
            </div>
          )}
        </div>

        <div style={{ border: "1px solid #ddd", borderRadius: 12, padding: 16 }}>
          <h2 style={{ fontSize: 18, fontWeight: 600 }}>2) Chọn ảnh sản phẩm</h2>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          />
          <div style={{ marginTop: 8, fontSize: 12, color: "#666" }}>
            Đã chọn: {files.length} ảnh
          </div>
        </div>
      </div>

      {files.length > 0 && (
        <section style={{ marginTop: 16 }}>
          <h2 style={{ fontSize: 18, fontWeight: 600 }}>Preview ảnh sản phẩm</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 8, marginTop: 8 }}>
            {fileUrls.slice(0, 24).map((url, idx) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={idx}
                src={url}
                alt={`file-${idx}`}
                style={{ width: "100%", aspectRatio: "1/1", objectFit: "cover", borderRadius: 10, border: "1px solid #eee" }}
              />
            ))}
          </div>
          {files.length > 24 && <div style={{ marginTop: 8, color: "#666", fontSize: 12 }}>… và {files.length - 24} ảnh nữa</div>}
        </section>
      )}

      {error && (
        <div style={{ marginTop: 16, padding: 12, background: "#ffecec", border: "1px solid #ffb4b4", borderRadius: 10 }}>
          <b>Lỗi:</b> {error}
        </div>
      )}

      <div style={{ marginTop: 16, display: "flex", gap: 12 }}>
        <button
          onClick={onProcess}
          disabled={loading}
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            border: "1px solid #222",
            background: loading ? "#ddd" : "#111",
            color: loading ? "#333" : "#fff",
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Đang xử lý..." : "Xử lý & Tải ZIP"}
        </button>

        <button
          onClick={() => { setFrame(null); setFiles([]); setError(""); }}
          disabled={loading}
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            border: "1px solid #ddd",
            background: "#fff",
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          Reset
        </button>
      </div>
    </main>
  );
}
