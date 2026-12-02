const express = require("express");
const prisma = require("../config/db");
const router = express.Router();

const { pricesSchema, ratesSchema } = require("../validations/dataSchemas");

// middlware autoryzacji JWT
const { verifyToken, requireOwnerOrAdmin } = require("../middleware/auth");

// Pobieranie wszystkich miast (idealne do listy rozwijanej na froncie)
router.get("/cities", verifyToken, async (req, res) => {
  try {
    const cities = await prisma.city.findMany({
      orderBy: { name: "asc" }, // Od razu sortujemy alfabetycznie dla wygody
    });
    res.status(200).json(cities);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Nie udało się pobrać miast",
    });
  }
});

// Pobieranie cen mieszkań (z opcją filtrowania)
// Filtrowanie po roku, kwartale, typie rynku i typie ceny - dowoli (tzn. same kwartały nie przejdą)
// Przykładowe zapytanie: /api/prices?ystart=2023&qstart=1&yend=2023&qend=4&marketType=pierwotny&priceType=ofertowe - pobierze średnie ceny ofertowe mieszkań na rynku pierwotnym od 1 kwartału 2023 do 4 kwartału 2023
router.get("/prices", verifyToken, async (req, res) => {
  try {
    const validation = pricesSchema.safeParse(req.query);
    if (!validation.success) {
      const errors = validation.error.issues.map((issue) => ({
        field: issue.path.join("."),
        code: issue.code,
      }));
      return res.status(400).json({ success: false, errors });
    }
    const {
      ystart: yStart,
      qstart: qStart,
      yend: yEnd,
      qend: qEnd,
      marketType,
      priceType,
    } = validation.data;
    const whereFilter = {};
    if (yStart && yEnd && yStart == yEnd) {
      whereFilter.year = yStart;
      whereFilter.quarter = {
        gte: qStart,
        lte: qEnd,
      };
    } else if (yStart && yEnd && yStart < yEnd) {
      whereFilter.OR = [
        { year: yStart, quarter: { gte: qStart } },
        { year: { gt: yStart, lt: yEnd } },
        { year: yEnd, quarter: { lte: qEnd } },
      ];
    } else if (yStart && !yEnd) {
      whereFilter.OR = [
        { year: yStart, quarter: { gte: qStart } },
        { year: { gt: yStart } },
      ];
    } else if (!yStart && yEnd) {
      whereFilter.OR = [
        { year: { lt: yEnd } },
        { year: yEnd, quarter: { lte: qEnd } },
      ];
    }
    if (marketType) whereFilter.marketType = marketType;
    if (priceType) whereFilter.priceType = priceType;
    const prices = await prisma.housingPrice.findMany({
      where: whereFilter,
      orderBy: [{ year: "asc" }, { quarter: "asc" }],
    });
    res.status(200).json(prices);
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ success: false, message: "Nie udało się pobrać cen mieszkań" });
  }
});

// Zawsze ref, od poczatku miesiaca startowego do konca miesiaca koncowego, jesli podane sa miesiace
// Filtrowanie dowolne (tzn. same miesiące nie przejdą)
// Zakresy dat są włączne
// Przykładowe zapytanie: /api/rates?ystart=2023&mstart=1&yend=2025&mend=11 - pobierze stopy procentowe od 1 stycznia 2023 do 31 listopada 2025
router.get("/rates", verifyToken, async (req, res) => {
  try {
    const validation = ratesSchema.safeParse(req.query);
    if (!validation.success) {
      const errors = validation.error.issues.map((issue) => ({
        field: issue.path.join("."),
        code: issue.code,
      }));
      return res.status(400).json({ success: false, errors });
    }
    const { ystart: y, mstart: m, yend: yE, mend: mE } = validation.data;
    const whereFilter = { rateType: "ref" };
    const dateRange = {};
    if (y) {
      dateRange.gte = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
    }
    if (yE) {
      dateRange.lt = new Date(Date.UTC(yE, mE, 1, 0, 0, 0));
    }
    if (Object.keys(dateRange).length > 0) {
      whereFilter.validFrom = dateRange;
    }
    const rates = await prisma.interestRate.findMany({
      where: whereFilter,
      orderBy: { validFrom: "asc" },
    });
    res.status(200).json(rates);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Nie udało się pobrać stóp procentowych",
    });
  }
});

module.exports = router;
