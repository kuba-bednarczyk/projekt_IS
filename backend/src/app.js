const express = require("express");
const cookieParser = require("cookie-parser");
const prisma = require("./config/db"); // połączenie z bazą

const dataRoutes = require("./routes/dataRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const importRoutes = require("./routes/importRoutes");
const exportRoutes = require("./routes/exportRoutes");

const app = express();

// Middleware
app.use(express.json({ limit: "5mb" })); // parsuje body JSON (limit zwiększony dla zdjęć Base64)
app.use(cookieParser()); // do obsługi ciasteczek HttpOnly

app.use("/api", dataRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/export", exportRoutes);
app.use("/api/users", userRoutes);
app.use("/api/import", importRoutes);

// endpoint testowy STATUS
app.get("/api/status", async (req, res) => {
  try {
    // próbne zapytanie do bazy
    const cityCount = await prisma.city.count();
    res.json({
      status: "Server is running.",
      miastaWBazie: cityCount,
    });
  } catch (error) {
    console.error("Błąd bazy danych:", error);
    res.status(500).json({ error: "Server is running. Database is down." });
  }
});

module.exports = app;
