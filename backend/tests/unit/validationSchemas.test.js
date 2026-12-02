// Testy jednostkowe schematów walidacji zod.
const { pricesSchema } = require("../../src/validations/dataSchemas");
const { userSchema } = require("../../src/validations/userSchemas");

describe("Walidacja – pricesSchema", () => {
  test("powinien uzupełnić domyślne kwartały i zamienić marketType na małe litery", () => {
    const result = pricesSchema.safeParse({ marketType: "Pierwotny" });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ qstart: 1, qend: 4, marketType: "pierwotny" });
  });

  test("powinien odrzucić kwartał spoza zakresu 1–4", () => {
    const result = pricesSchema.safeParse({ qstart: "7" });

    expect(result.success).toBe(false);
    expect(result.error.issues[0].path).toEqual(["qstart"]);
  });
});

describe("Walidacja – userSchema", () => {
  test("powinien odrzucić za krótkie hasło z czytelnym komunikatem", () => {
    const result = userSchema.safeParse({ password: "123" });

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe(
      "Hasło jest za krótkie. Musi mieć minimum 8 znaków.",
    );
  });

  test("powinien zamienić rolę na wielkie litery i odrzucić nieznaną rolę", () => {
    expect(userSchema.safeParse({ role: "admin" }).data.role).toBe("ADMIN");
    expect(userSchema.safeParse({ role: "superuser" }).success).toBe(false);
  });
});
