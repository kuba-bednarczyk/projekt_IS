// Test integracyjny importu XML: multer + parser XML + walidacja zod + serwisy importu.
const path = require("path");
const request = require("supertest");
const { createToken } = require("../helpers"); // ustawia JWT_SECRET – musi być przed app
const prisma = require("../../src/config/db");
const app = require("../../src/app");

jest.mock("../../src/config/db", () => require("../helpers").createPrismaMock());

const DATA_DIR = path.join(__dirname, "../../data");

describe("Integracja – import danych XML", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "log").mockImplementation(() => {}); // wyciszenie logów serwisów
    prisma.city.findMany.mockResolvedValue([{ id: 1, name: "Kraków" }]);
    prisma.housingPrice.createMany.mockResolvedValue({ count: 0 });
    prisma.interestRate.createMany.mockResolvedValue({ count: 0 });
  });

  test("POST /api/import jako ADMIN z prawdziwymi plikami XML powinien zwrócić 200 i zapisać dane", async () => {
    const res = await request(app)
      .post("/api/import")
      .set("Cookie", `token=${createToken("ADMIN")}`)
      .attach("prices", path.join(DATA_DIR, "ceny_mieszkan.xml"))
      .attach("rates", path.join(DATA_DIR, "stopy_procentowe.xml"));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "ok" });

    const prices = prisma.housingPrice.createMany.mock.calls[0][0].data;
    const rates = prisma.interestRate.createMany.mock.calls[0][0].data;
    expect(prices.length).toBeGreaterThan(0);
    expect(rates).toContainEqual(expect.objectContaining({ rateType: "ref" }));
  });
});
