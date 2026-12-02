// Wspólne narzędzia dla testów jednostkowych i integracyjnych.
const jwt = require("jsonwebtoken");

// Moduły auth czytają JWT_SECRET przy załadowaniu, dlatego helpers
// trzeba zaimportować PRZED middleware/routami/app.
process.env.JWT_SECRET = "test-secret";

const TEST_USERS = {
  USER: { userId: 1, email: "user@test.pl", nickname: "user", role: "USER" },
  ADMIN: { userId: 2, email: "admin@test.pl", nickname: "admin", role: "ADMIN" },
};

// Podpisuje token JWT dla użytkownika o podanej roli ("USER" lub "ADMIN").
const createToken = (role) =>
  jwt.sign(TEST_USERS[role], process.env.JWT_SECRET, { expiresIn: "1h" });

// Atrapa klienta Prisma – użycie: jest.mock(".../src/config/db", () => require(".../helpers").createPrismaMock())
const createPrismaMock = () => ({
  user: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  city: {
    findMany: jest.fn(),
    upsert: jest.fn(),
    count: jest.fn(),
  },
  housingPrice: {
    findMany: jest.fn(),
    createMany: jest.fn(),
  },
  interestRate: {
    findMany: jest.fn(),
    createMany: jest.fn(),
  },
});

module.exports = { TEST_USERS, createToken, createPrismaMock };
