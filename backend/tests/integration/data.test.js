// Testy integracyjne endpointu cen mieszkań: auth + walidacja zod + budowanie filtra.
const request = require("supertest");
const { createToken } = require("../helpers"); // ustawia JWT_SECRET – musi być przed app
const prisma = require("../../src/config/db");
const app = require("../../src/app");

jest.mock("../../src/config/db", () => require("../helpers").createPrismaMock());

describe("Integracja – ceny mieszkań", () => {
  beforeEach(() => jest.clearAllMocks());

  test("GET /api/prices bez tokena powinien zwrócić 401", async () => {
    const res = await request(app).get("/api/prices");

    expect(res.status).toBe(401);
    expect(prisma.housingPrice.findMany).not.toHaveBeenCalled();
  });

  test("GET /api/prices z filtrami powinien zwrócić 200 i przekazać poprawny filtr do bazy", async () => {
    prisma.housingPrice.findMany.mockResolvedValue([{ id: 1, year: 2023, quarter: 1 }]);

    const res = await request(app)
      .get("/api/prices")
      .query({ ystart: 2023, qstart: 1, yend: 2023, qend: 4, marketType: "Pierwotny", priceType: "ofertowe" })
      .set("Cookie", `token=${createToken("USER")}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(prisma.housingPrice.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          year: 2023,
          quarter: { gte: 1, lte: 4 },
          marketType: "pierwotny",
          priceType: "ofertowe",
        },
      }),
    );
  });
});
