// Testy integracyjne uprawnień do listy użytkowników (rola z prawdziwego tokena JWT).
const request = require("supertest");
const { createToken } = require("../helpers"); // ustawia JWT_SECRET – musi być przed app
const prisma = require("../../src/config/db");
const app = require("../../src/app");

jest.mock("../../src/config/db", () => require("../helpers").createPrismaMock());

describe("Integracja – użytkownicy", () => {
  beforeEach(() => jest.clearAllMocks());

  test("GET /api/users powinien zwrócić 403 dla USER i 200 z listą dla ADMIN", async () => {
    prisma.user.findMany.mockResolvedValue([{ id: 1, nickname: "user", role: "USER" }]);

    const userRes = await request(app)
      .get("/api/users")
      .set("Cookie", `token=${createToken("USER")}`);

    expect(userRes.status).toBe(403);
    expect(prisma.user.findMany).not.toHaveBeenCalled();

    const adminRes = await request(app)
      .get("/api/users")
      .set("Cookie", `token=${createToken("ADMIN")}`);

    expect(adminRes.status).toBe(200);
    expect(adminRes.body.data).toHaveLength(1);
  });

  test("GET /api/users nie powinien pobierać z bazy haseł użytkowników", async () => {
    prisma.user.findMany.mockResolvedValue([]);

    await request(app)
      .get("/api/users")
      .set("Cookie", `token=${createToken("ADMIN")}`);

    const { select } = prisma.user.findMany.mock.calls[0][0];
    expect(select.password).toBeFalsy();
  });
});
