/** @type {import('jest').Config} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  rootDir: ".",
  setupFiles: ["<rootDir>/tests/testEnv.ts"], // Set biến môi trường TRƯỚC khi app.ts được import
  testMatch: ["<rootDir>/tests/**/*.test.ts"],
  testTimeout: 30000, // Tăng timeout vì integration test cần thời gian khởi động MongoDB in-memory
  collectCoverageFrom: ["src/**/*.ts", "!src/server.ts", "!src/scripts/**"],
  coverageDirectory: "coverage",
};
