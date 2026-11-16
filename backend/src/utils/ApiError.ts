// Class lỗi tùy biến - mọi lỗi nghiệp vụ trong controller/service nên throw class này
// thay vì throw Error thường, để middleware xử lý lỗi biết chính xác statusCode trả về.
export class ApiError extends Error {
  statusCode: number;
  isOperational: boolean; // true = lỗi nghiệp vụ dự đoán trước (400,404...), false = lỗi hệ thống

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message = "Yêu cầu không hợp lệ") {
    return new ApiError(400, message);
  }
  static unauthorized(message = "Chưa xác thực, vui lòng đăng nhập") {
    return new ApiError(401, message);
  }
  static forbidden(message = "Bạn không có quyền thực hiện thao tác này") {
    return new ApiError(403, message);
  }
  static notFound(message = "Không tìm thấy tài nguyên") {
    return new ApiError(404, message);
  }
  static conflict(message = "Dữ liệu đã tồn tại") {
    return new ApiError(409, message);
  }
}
