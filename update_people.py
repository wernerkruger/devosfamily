#!/usr/bin/env python3
"""
Regenerate data.js and data.json from data.csv for the family tree website.

Expected CSV columns:
  SlotGeneration, Id, Father, Mother,
  FirstName, MiddleName, LastNameAtBirth, LastNameCurrent,
  BirthDate, BirthLocation, DeathDate, DeathLocation

After adding or editing rows in data.csv, run:
    python3 update_people.py

Then refresh index.html in your browser.
"""

from __future__ import annotations

import csv
import json
import sys
from pathlib import Path


def parent_id(value: str) -> str | None:
    value = (value or "").strip()
    return value if value and value != "0" else None


def display_name(row: dict[str, str]) -> str:
    parts = [
        row.get("FirstName", "").strip(),
        row.get("MiddleName", "").strip(),
        row.get("LastNameAtBirth", "").strip(),
    ]
    return " ".join(part for part in parts if part)


def load_people(csv_path: Path) -> tuple[dict[str, dict], list[str]]:
    people: dict[str, dict] = {}

    with csv_path.open(newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            person_id = (row.get("Id") or "").strip()
            if not person_id or person_id in people:
                continue

            father_id = parent_id(row.get("Father", ""))
            mother_id = parent_id(row.get("Mother", ""))

            generation_raw = (row.get("SlotGeneration") or "").strip()
            generation = int(generation_raw) if generation_raw.isdigit() else 0

            people[person_id] = {
                "id": person_id,
                "name": display_name(row),
                "firstName": row.get("FirstName", "").strip(),
                "middleName": row.get("MiddleName", "").strip(),
                "lastNameAtBirth": row.get("LastNameAtBirth", "").strip(),
                "lastNameCurrent": row.get("LastNameCurrent", "").strip(),
                "birthDate": row.get("BirthDate", "").strip(),
                "deathDate": row.get("DeathDate", "").strip(),
                "birthLocation": row.get("BirthLocation", "").strip(),
                "deathLocation": row.get("DeathLocation", "").strip(),
                "generation": generation,
                "fatherId": father_id,
                "motherId": mother_id,
            }

    root = next((person for person in people.values() if person["generation"] == 1), None)
    if root is None:
        raise SystemExit("No root person found (SlotGeneration = 1).")

    roots = sorted(
        (person for person in people.values() if person["generation"] == 1),
        key=lambda person: (person["birthDate"] or "9999", person["name"]),
    )
    root_ids = [person["id"] for person in roots]

    return people, root_ids


def write_outputs(base_dir: Path, people: dict[str, dict], root_ids: list[str]) -> None:
    payload = {
        "rootId": root_ids[0],
        "rootIds": root_ids,
        "people": people,
    }

    data_js = base_dir / "data.js"
    data_json = base_dir / "data.json"

    data_js.write_text(
        f"const FAMILY_DATA = {json.dumps(payload, ensure_ascii=False, separators=(',', ':'))};\n",
        encoding="utf-8",
    )
    data_json.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def main() -> None:
    base_dir = Path(__file__).resolve().parent
    csv_path = base_dir / "data.csv"

    if not csv_path.is_file():
        print(f"CSV not found: {csv_path}", file=sys.stderr)
        raise SystemExit(1)

    people, root_ids = load_people(csv_path)
    write_outputs(base_dir, people, root_ids)

    root_names = ", ".join(people[root_id]["name"] for root_id in root_ids)
    print(f"Updated tree data for {len(people)} people. Root generation: {root_names}")


if __name__ == "__main__":
    main()
