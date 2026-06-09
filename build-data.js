#!/usr/bin/env node
/**
 * Regenerate data.js from data.csv after updating the CSV.
 * Usage: node build-data.js
 */
const fs = require("fs");
const path = require("path");

const csvPath = path.join(__dirname, "data.csv");
const csv = fs.readFileSync(csvPath, "utf8");
const lines = csv.trim().split("\n");
const headers = lines[0].split(",");

function parseLine(line) {
  const result = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (c === "," && !inQuotes) {
      result.push(cur);
      cur = "";
      continue;
    }
    cur += c;
  }
  result.push(cur);
  return result;
}

const people = new Map();
for (let i = 1; i < lines.length; i++) {
  const vals = parseLine(lines[i]);
  const row = {};
  headers.forEach((h, j) => (row[h] = vals[j] || ""));
  const id = row.Id;
  if (!id || people.has(id)) continue;

  const fatherId = row.Father;
  const motherId = row.Mother;

  people.set(id, {
    id,
    name: [row.FirstName, row.MiddleName, row.LastNameAtBirth]
      .filter(Boolean)
      .join(" "),
    firstName: row.FirstName,
    middleName: row.MiddleName,
    lastNameAtBirth: row.LastNameAtBirth,
    lastNameCurrent: row.LastNameCurrent,
    birthDate: row.BirthDate,
    deathDate: row.DeathDate,
    birthLocation: row.BirthLocation,
    deathLocation: row.DeathLocation,
    generation: parseInt(row.SlotGeneration, 10) || 0,
    fatherId: fatherId && fatherId !== "0" ? fatherId : null,
    motherId: motherId && motherId !== "0" ? motherId : null,
  });
}

const roots = [...people.values()]
  .filter((p) => p.generation === 1)
  .sort((a, b) => {
    const aDate = a.birthDate || "9999";
    const bDate = b.birthDate || "9999";
    if (aDate !== bDate) return aDate.localeCompare(bDate);
    return a.name.localeCompare(b.name);
  });

if (!roots.length) {
  console.error("No root person found (SlotGeneration = 1).");
  process.exit(1);
}

const rootIds = roots.map((p) => p.id);

const payload = {
  rootId: rootIds[0],
  rootIds,
  people: Object.fromEntries(people),
};

fs.writeFileSync(
  path.join(__dirname, "data.js"),
  `const FAMILY_DATA = ${JSON.stringify(payload)};\n`
);
fs.writeFileSync(
  path.join(__dirname, "data.json"),
  JSON.stringify(payload, null, 2) + "\n"
);

console.log(
  `Built data for ${people.size} people. Root generation: ${roots.map((p) => p.name).join(", ")}`
);
