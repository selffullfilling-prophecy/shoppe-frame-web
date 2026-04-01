from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from PIL import Image, ImageOps
import io, zipfile, os, re

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

TARGET_SIZE = (1024, 1024)
MAX_FILES = 50  # giới hạn số ảnh (tuỳ bạn)

def safe_stem(filename: str) -> str:
    base = os.path.splitext(filename)[0]
    base = re.sub(r"[^a-zA-Z0-9_-]+", "_", base).strip("_")
    return base or "image"

def process_single_image(image_bytes: bytes, frame_img: Image.Image) -> bytes:
    # EXIF transpose để chống ảnh bị xoay sai
    original = ImageOps.exif_transpose(Image.open(io.BytesIO(image_bytes))).convert("RGBA")

    # Pad thành vuông 1024x1024, nền trắng
    processed = ImageOps.pad(original, TARGET_SIZE, color="white", centering=(0.5, 0.5))

    # Dán khung lên
    processed.paste(frame_img, (0, 0), frame_img)

    # Xuất JPEG
    out = io.BytesIO()
    processed.convert("RGB").save(out, format="JPEG", quality=90, optimize=True)
    return out.getvalue()

@app.post("/api/process-images")
async def process_images(
    files: list[UploadFile] = File(...),
    frame: UploadFile = File(...)
):
    if len(files) == 0:
        raise HTTPException(status_code=400, detail="No files uploaded")
    if len(files) > MAX_FILES:
        raise HTTPException(status_code=400, detail=f"Too many files (max {MAX_FILES})")

    frame_bytes = await frame.read()
    frame_img = Image.open(io.BytesIO(frame_bytes)).convert("RGBA")
    frame_img = frame_img.resize(TARGET_SIZE, resample=Image.Resampling.LANCZOS)

    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as z:
        for i, file in enumerate(files, start=1):
            content = await file.read()
            try:
                processed_bytes = process_single_image(content, frame_img)
            except Exception as e:
                # bỏ qua file lỗi, hoặc bạn có thể raise luôn
                print("Error:", file.filename, e)
                continue

            stem = safe_stem(file.filename)
            filename = f"shopee_{i:03d}_{stem}.jpg"
            z.writestr(filename, processed_bytes)

    zip_buffer.seek(0)
    return StreamingResponse(
        zip_buffer,
        media_type="application/zip",
        headers={"Content-Disposition": "attachment; filename=shopee_images.zip"}
    )