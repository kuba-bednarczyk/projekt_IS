// Testy jednostkowe serwisu importu cen mieszkań (Prisma zamockowana).
const prisma = require("../../src/config/db");
const { importHousingPrices } = require("../../src/services/importHousingPrices");

jest.mock("../../src/config/db", () => require("../helpers").createPrismaMock());

// Dane w formacie zwracanym przez parser XML: 1 kwartał, 1 miasto w każdej kategorii
const pozycja = (cena) => ({ pozycja: [{ "@_id": "Kraków", "@_cena": cena }] });
const parsedXml = {
  ceny_mieszkan: {
    Kwartal: [
      {
        "@_id": "III 2006",
        pierwotny_ofertowe: pozycja("6021,00"),
        pierwotny_transakcyjne: pozycja("5000,00"),
        wtorny_ofertowe: pozycja("7114,00"),
        wtorny_transakcyjne: pozycja("4881,00"),
      },
    ],
  },
};

describe("Serwis importHousingPrices", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "log").mockImplementation(() => {}); // wyciszenie logów serwisu
    prisma.city.findMany.mockResolvedValue([{ id: 10, name: "Kraków" }]);
    prisma.housingPrice.createMany.mockResolvedValue({ count: 4 });
  });

  test("powinien przekształcić kwartał, cenę i kategorię na rekordy bazy", async () => {
    await importHousingPrices(parsedXml);

    const { data } = prisma.housingPrice.createMany.mock.calls[0][0];
    expect(data).toHaveLength(4);
    expect(data).toContainEqual({
      cityId: 10,
      year: 2006,
      quarter: 3,
      marketType: "wtórny",
      priceType: "transakcyjne",
      price: "4881.00",
    });
  });

  test("powinien dodać każde miasto do słownika tylko raz", async () => {
    await importHousingPrices(parsedXml);

    expect(prisma.city.upsert).toHaveBeenCalledTimes(1);
    expect(prisma.city.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { name: "Kraków" } }),
    );
  });
});
