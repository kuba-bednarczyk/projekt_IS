// Testy jednostkowe middleware autoryzacji (bez Expressa – sztuczne req/res/next).
const { createToken, TEST_USERS } = require("../helpers"); // ustawia JWT_SECRET – musi być przed auth
const {
  verifyToken,
  requireRole,
  requireOwnerOrAdmin,
} = require("../../src/middleware/auth");

// Minimalna atrapa obiektu res z łańcuchowym status().json()
const createRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe("Middleware auth", () => {
  test("verifyToken bez tokena powinien zwrócić 401 i nie wołać next", () => {
    const req = { cookies: {}, header: () => undefined };
    const res = createRes();
    const next = jest.fn();

    verifyToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("verifyToken z poprawnym tokenem w cookie powinien ustawić req.user i wołać next", () => {
    const req = { cookies: { token: createToken("ADMIN") }, header: () => undefined };
    const res = createRes();
    const next = jest.fn();

    verifyToken(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.user).toMatchObject(TEST_USERS.ADMIN);
  });

  test("requireRole('ADMIN') powinien zwrócić 403 dla roli USER", () => {
    const req = { user: TEST_USERS.USER };
    const res = createRes();
    const next = jest.fn();

    requireRole("ADMIN")(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test("requireOwnerOrAdmin powinien przepuścić właściciela i zablokować innego użytkownika", () => {
    const owner = { user: TEST_USERS.USER, params: { id: String(TEST_USERS.USER.userId) } };
    const stranger = { user: TEST_USERS.USER, params: { id: "999" } };
    const next = jest.fn();
    const res = createRes();

    requireOwnerOrAdmin(owner, createRes(), next);
    requireOwnerOrAdmin(stranger, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(403);
  });
});
