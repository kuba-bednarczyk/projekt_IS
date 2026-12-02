// Testy integracyjne autoryzacji: prawdziwe app, JWT, bcrypt i middleware – mockowana tylko Prisma.
const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { TEST_USERS } = require("../helpers"); // ustawia JWT_SECRET – musi być przed app
const prisma = require("../../src/config/db");
const app = require("../../src/app");

jest.mock("../../src/config/db", () => require("../helpers").createPrismaMock());

describe("Integracja – autoryzacja", () => {
  const { userId, email, nickname, role } = TEST_USERS.USER;
  const password = "haslo1234";
  let hashedPassword;

  beforeAll(async () => {
    hashedPassword = await bcrypt.hash(password, 4); // niski koszt – szybszy test
  });

  beforeEach(() => jest.clearAllMocks());

  test("logowanie powinno ustawić cookie HttpOnly, które daje dostęp do /api/auth/me", async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce({ id: userId, email, nickname, role, password: hashedPassword }) // login
      .mockResolvedValueOnce({ id: userId, email, nickname, role }); // /me

    const loginRes = await request(app).post("/api/auth/login").send({ email, password });

    expect(loginRes.status).toBe(200);
    const cookies = loginRes.headers["set-cookie"];
    expect(cookies[0]).toMatch(/^token=/);
    expect(cookies[0]).toMatch(/HttpOnly/);

    const meRes = await request(app).get("/api/auth/me").set("Cookie", cookies);

    expect(meRes.status).toBe(200);
    expect(meRes.body).toEqual({ userId, email, role, nickname });
    expect(prisma.user.findUnique).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: { id: userId } }),
    );
  });

  test("GET /api/auth/me z tokenem podpisanym innym kluczem powinien zwrócić 403", async () => {
    const fakeToken = jwt.sign(TEST_USERS.USER, "inny-klucz");

    const res = await request(app).get("/api/auth/me").set("Cookie", `token=${fakeToken}`);

    expect(res.status).toBe(403);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });
});
