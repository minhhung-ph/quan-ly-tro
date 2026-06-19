from fastapi import FastAPI, UploadFile, File, Form, Security, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import APIKeyHeader
from datetime import datetime
import uvicorn
import os
import tempfile
import traceback
import cv2
import numpy as np
from google import genai
import json 
from google.cloud import firestore
from dotenv import load_dotenv

import firebase_admin
from firebase_admin import credentials, firestore
import cloudinary
import cloudinary.uploader

app = FastAPI(title="AI Meter Reader - 2 Steps Verification")
load_dotenv()
raw_config_str = os.getenv("RAW_CONFIG")
if raw_config_str:
    config = json.loads(raw_config_str)
    FIREBASE_KEY_PATH = config.get("FIRE_BASE")
    CRON_SECRET_KEY = config.get("CRON_SECRET_KEY")
    GEMINI_API_KEY = config.get("GEMINI_API_KEY")
    cloudinary.config( 
        cloud_name = config.get("CLOUDINARY_CLOUD_NAME"), 
        api_key = config.get("CLOUDINARY_API_KEY"), 
        api_secret = config.get("CLOUDINARY_API_SECRET"),
        secure = True
    )
else:
    print("Cảnh báo: Không tìm thấy biến RAW_CONFIG. Kiểm tra lại bước mapping!")

if not GEMINI_API_KEY or not FIREBASE_KEY_PATH: 
    raise ValueError("LỖI: Thiếu biến môi trường (Gemini hoặc Firebase)")

#cấu hình gemini
gemini_client = genai.Client(api_key=GEMINI_API_KEY)

#cấu hình database firestore
cred = credentials.Certificate(FIREBASE_KEY_PATH)
try:
    firebase_admin.get_app()
except ValueError:
    firebase_admin.initialize_app(cred)
db = firestore.client()

#cấu hình cloudinary lưu ảnh
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
api_key_header = APIKeyHeader(name="X-Cron-Secret", auto_error=True)

def verify_cron_key(api_key: str = Security(api_key_header)):
    if api_key != CRON_SECRET_KEY:
        raise HTTPException(status_code=403, detail="Cấm truy cập! Sai mã bí mật.")
    return api_key

@app.post("/api/cron/generate-monthly-invoices", dependencies=[Depends(verify_cron_key)])
async def auto_generate_monthly_invoices():
    try:
        billing_month = datetime.now().strftime("%Y_%m")
        rooms_ref = db.collection('rooms').where('status', '==', 'occupied').stream()
        
        batch = db.batch()
        count = 0

        for room_doc in rooms_ref:
            room_id = room_doc.id
            room_data = room_doc.to_dict()
            invoice_id = f"{billing_month}_{room_id}"
            invoice_ref = db.collection('invoices').document(invoice_id)
            invDoc = invoice_ref.get()
            elecFee = 0
            if invDoc.exists:
                inv_data = invDoc.to_dict()
                elecFee = inv_data.get("fee",{}).get("electricity",{}).get("total",0)
            rentFee = room_data.get("base_rent_price", 0)
            waterFee = room_data.get("water_price_per_person", 0)*room_data.get("tenant_count", 1)
            invoice_data = {
                "room_id": room_id,
                "room_name": room_data.get("name"),
                "billing_month": billing_month,
                "type": "monthly",
                "status": "unpaid",
                "recorded_at": firestore.SERVER_TIMESTAMP,
                "fees": {
                    "rent": rentFee,
                    "water": {
                        "price": room_data.get("water_price_per_person", 0),
                        "tenantCount": room_data.get("tenant_count", 1),
                        "total": waterFee
                    }
                },
                "paid_amount": 0,
                "title": f"Hóa đơn Tháng {datetime.now().strftime('%m')}/{datetime.now().strftime('%Y')}",
                "tenant_id": room_data.get("tenant_id"),
                "tenant_name": room_data.get("tenant",{}).get("full_name") or 'Khách thuê',
                "total_cost": rentFee + waterFee + elecFee
            }
            batch.set(invoice_ref, invoice_data, merge=True)
            count += 1

        batch.commit()
        return {"status": "success", "message": f"Đã khởi tạo {count} hóa đơn cho tháng {billing_month}"}

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
# =====================================================================
# quét ảnh
# =====================================================================
@app.post("/api/scan-meter")
async def scan_meter(
    room_id: str = Form(...), 
    image: UploadFile = File(...)
):
    temp_path = None
    try:
        room_ref = db.collection('rooms').document(room_id)
        room_doc = room_ref.get()
        if not room_doc.exists:
            return {"status": "error", "message": f"Không tìm thấy phòng với ID: {room_id}"}
        room_data = room_doc.to_dict()
        last_reading = room_data["current_electricity_index"]
        unit_price = room_data["electricity_price"]

        #nén ảnh bằng OpenCV
        contents = await image.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        max_dimension = 1024
        h, w = img.shape[:2]
        if max(h, w) > max_dimension:
            scale = max_dimension / float(max(h, w))
            img = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)

        fd, temp_path = tempfile.mkstemp(suffix=".jpg")
        os.close(fd) 
        cv2.imwrite(temp_path, img, [int(cv2.IMWRITE_JPEG_QUALITY), 80])
        sample_file = gemini_client.files.upload(file=temp_path)
        prompt = """
        BẠN LÀ MỘT CHUYÊN GIA GHI CHỈ SỐ ĐỒNG HỒ ĐIỆN KHẮT KHE VÀ CHÍNH XÁC.
        HÃY PHÂN TÍCH BỨC ẢNH NÀY VÀ LÀM THEO CÁC BƯỚC SAU:

        **TẦNG 0: KIỂM TRA ĐẦU VÀO (BẮT BUỘC)**
        - Nhìn tổng thể: Đây có phải là mặt đồng hồ đo điện không? Nếu KHÔNG PHẢI (ví dụ: ảnh chó mèo, phong cảnh, selfie...), HÃY TRẢ VỀ CHÍNH XÁC CHUỖI: "NOT_A_METER".
        - Kiểm tra chất lượng: Nếu là đồng hồ nhưng ảnh quá mờ, chói sáng mất hết số, hoặc bị che khuất khiến bạn KHÔNG THỂ chắc chắn 100% về các con số, TUYỆT ĐỐI KHÔNG ĐƯỢC ĐOÁN BỪA. HÃY TRẢ VỀ CHÍNH XÁC CHUỖI: "UNREADABLE".

        **TẦNG 1: XÁC ĐỊNH DÃY SỐ VÀ CẤU TRÚC ĐỒNG HỒ**
        - Hãy đọc TOÀN BỘ dãy số liền kề nhau trên đồng hồ (bao gồm cả ô màu đen và màu đỏ/viền đỏ nếu có).
        - Hiểu cấu trúc: Đồng hồ điện cơ học tại Việt Nam thường có 5 hoặc 6 chữ số. CHỮ SỐ CUỐI CÙNG (ngoài cùng bên phải, thường nằm trong ô đỏ hoặc ô trắng) CHÍNH LÀ PHẦN THẬP PHÂN (0.1 kWh).

        **TẦNG 2: XỬ LÝ LỌC NHIỄU VÀ TOÁN HỌC (QUAN TRỌNG NHẤT)**
        - Bước 1 (Lọc nửa số): Nếu có số đang xoay nửa chừng, lấy số nhỏ hơn.
        - Bước 2 (Cắt số thập phân): BẮT BUỘC phải BỎ ĐI 1 chữ số cuối cùng (ngoài cùng bên phải) của dãy số vừa đọc được. ĐÂY LÀ LỆNH SINH TỬ.
          *Ví dụ: Nếu mắt bạn nhìn thấy '16042' -> Bạn phải cắt bỏ số '2' -> Dãy số còn lại là '1604'.*
          *Ví dụ: Nếu mắt bạn nhìn thấy '00189' -> Bạn phải cắt bỏ số '9' -> Dãy số còn lại là '0018'.*
        - Bước 3 (Xóa số 0): Xóa bỏ các số 0 vô nghĩa ở đầu dãy số còn lại (Ví dụ: '0018' thành '18').

        **TẦNG 3: CẤU TRÚC KẾT QUẢ ĐẦU RA**
        - KHÔNG đọc các thông số rác in sẵn như: 10000, 1000, 220V, Seri...
        - KẾT QUẢ CHỈ ĐƯỢC PHÉP LÀ MỘT TRONG CÁC LỰA CHỌN SAU: DÃY SỐ NGUYÊN, HOẶC CHUỖI "NOT_A_METER", HOẶC CHUỖI "UNREADABLE". Không thêm bất kỳ chữ nào khác.
        """
        response = gemini_client.models.generate_content(
            model='gemini-2.5-flash-lite', 
            contents=[sample_file, prompt]
        )
        result_text = response.text.strip()

        #trả kết quả
        if result_text in ["NOT_A_METER", "UNREADABLE"]:
            return {"status": "error", "message": f"Ảnh không hợp lệ: {result_text}"}
        
        elif result_text.isdigit():
            current_reading = int(result_text)
            
            return {
                "status": "success",
                "message": "AI đọc thành công. Đang chờ bạn xác nhận.",
                "data": {
                    "room_id": room_id,
                    "last_month_reading": last_reading,
                    "current_reading": current_reading,
                    "unit_price": unit_price
                }
            }
        else:
            return {"status": "error", "message": f"Lỗi AI: {result_text}"}

    except Exception as e:
        traceback.print_exc()
        return {"status": "error", "message": str(e)}

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


# =====================================================================
# lưu dữ liệu
# =====================================================================
@app.post("/api/save-invoice")
async def save_invoice(
    room_id: str = Form(...),
    billing_month: str = Form(...),
    final_reading: int = Form(...),
    image: UploadFile = File(...)
):
    temp_path = None
    try:
        room_ref = db.collection('rooms').document(room_id)
        room_doc = room_ref.get()
        if not room_doc.exists:
            return {"status": "error", "message": f"Không tìm thấy phòng với ID: {room_id}"}
        room_data = room_doc.to_dict()
        last_reading = room_data["current_electricity_index"]
        unit_price = room_data["electricity_price"]

        consumed = final_reading - last_reading
        total_cost = consumed * unit_price

        if consumed < 0:
            return {"status": "error", "message": "Số điện chốt không hợp lệ (nhỏ hơn tháng trước)."}

        # 2. Nén ảnh lại trước khi ném lên Cloudinary (Tiết kiệm băng thông)
        contents = await image.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        h, w = img.shape[:2]
        if max(h, w) > 1024:
            scale = 1024 / float(max(h, w))
            img = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)

        fd, temp_path = tempfile.mkstemp(suffix=".jpg")
        os.close(fd) 
        cv2.imwrite(temp_path, img, [int(cv2.IMWRITE_JPEG_QUALITY), 80])

        # 3. UPLOAD LÊN CLOUDINARY
        upload_result = cloudinary.uploader.upload(
            temp_path,
            folder=f"quan_ly_tro/meter_readings/{room_id}",
            public_id=billing_month,
            overwrite=True,
            resource_type="image"
        )
        image_cloud_url = upload_result.get("secure_url")

        # 4. LƯU VÀO DATABASE FIRESTORE
        invoice_doc_id = f"{billing_month}_{room_id}" 
        invoice_ref = db.collection('invoices').document(invoice_doc_id)
        room_ref = db.collection('rooms').document(room_id)
        doc = room_ref.get()
        oldElec = 0
        if doc.exists:
            room_data = doc.to_dict()
            oldElec = room_data.get('current_electricity_index')
        batch = db.batch()
        batch.update(room_ref, {"current_electricity_index": final_reading})
        batch.set(invoice_ref, {
            "room_id": room_id,
            "billing_month": billing_month,
            "recorded_at": firestore.SERVER_TIMESTAMP,
            "fees": {
                "electricity": {
                    "old": oldElec, 
                    "new": final_reading, 
                    "used": consumed, 
                    "price": unit_price, 
                    "total": total_cost,
                    "image_url": image_cloud_url
                }
            }
        }, merge=True)
        batch.commit()

        return {
            "status": "success",
            "message": "Lưu hóa đơn và hình ảnh thành công!",
            "data": {
                "image_url": image_cloud_url
            }
        }

    except Exception as e:
        traceback.print_exc()
        return {"status": "error", "message": str(e)}

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)