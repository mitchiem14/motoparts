import { ApiError } from "../../src/utils/ApiError";

describe("ApiError", () => {
  it("badRequest() trả về statusCode 400", () => {
    const err = ApiError.badRequest("Sai dữ liệu");
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe("Sai dữ liệu");
    expect(err.isOperational).toBe(true);
  });

  it("unauthorized() trả về statusCode 401", () => {
    expect(ApiError.unauthorized().statusCode).toBe(401);
  });

  it("forbidden() trả về statusCode 403", () => {
    expect(ApiError.forbidden().statusCode).toBe(403);
  });

  it("notFound() trả về statusCode 404", () => {
    expect(ApiError.notFound().statusCode).toBe(404);
  });

  it("conflict() trả về statusCode 409", () => {
    expect(ApiError.conflict().statusCode).toBe(409);
  });

  it("dùng message mặc định khi không truyền tham số", () => {
    expect(ApiError.notFound().message).toBe("Không tìm thấy tài nguyên");
  });
});
