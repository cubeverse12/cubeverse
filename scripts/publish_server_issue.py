#!/usr/bin/env python3
"""Publish a moderator-approved MINEVORA Minecraft server issue to the public JSON catalogue.

Never execute issue text. This file is invoked only after a maintainer adds server-approved.
The website and launcher can consume the same JSON at v4/data/servers.json.
"""
from __future__ import annotations

import datetime as dt
import hashlib
import ipaddress
import json
import os
from pathlib import Path
import re
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
DB = ROOT / "v4" / "data" / "servers.json"
SECTIONS = ("Nazwa", "Adres", "Kategoria", "Wersja", "Opis", "Strona", "Potwierdzenie")


def parse_body(raw: str) -> dict[str, str]:
    parts = re.split(r"(?m)^### (Nazwa|Adres|Kategoria|Wersja|Opis|Strona|Potwierdzenie)\s*$", raw)
    fields = {}
    for i in range(1, len(parts) - 1, 2):
        key, value = parts[i], parts[i + 1].strip()
        if key in fields:
            raise ValueError(f"Duplicated field: {key}")
        fields[key] = value
    if set(fields) != set(SECTIONS):
        raise ValueError("Required submission fields are missing")
    return fields


def valid_address(raw: str) -> str:
    address = raw.strip().lower()
    if len(address) > 253 or not re.fullmatch(r"[a-z0-9][a-z0-9.\-]{1,251}(?::[0-9]{1,5})?", address):
        raise ValueError("Invalid Minecraft Java server address")
    host, _, port = address.partition(":")
    if port and not 1 <= int(port) <= 65535:
        raise ValueError("Invalid Minecraft port")
    try:
        ip = ipaddress.ip_address(host)
        if not ip.is_global:
            raise ValueError("Not a public IP address")
    except ValueError as ex:
        if "Not a public IP" in str(ex):
            raise
        labels = host.split(".")
        if len(labels) < 2 or any(
            not label or len(label) > 63 or label.startswith("-") or label.endswith("-")
            for label in labels
        ):
            raise ValueError("Invalid public hostname") from None
        if host.endswith((".local", ".lan", ".internal", ".home", ".localhost")):
            raise ValueError("Local names cannot be listed")
        if not re.fullmatch(r"[a-z0-9.-]+", host) or all(x.isdigit() for x in labels):
            raise ValueError("Invalid public hostname")
    return address


def publish(event: dict, database: dict) -> bool:
    issue = event.get("issue") or {}
    title = str(issue.get("title") or "")
    if not title.startswith("[ZGŁOSZENIE SERWERA] "):
        print("Not a server registration issue; skipped")
        return False
    labels = {x.get("name") for x in issue.get("labels", []) if isinstance(x, dict)}
    if "server-approved" not in labels:
        raise ValueError("Only approved issues may be published")
    fields = parse_body(str(issue.get("body") or ""))
    name = fields["Nazwa"].strip()
    description = fields["Opis"].strip()
    category = fields["Kategoria"].strip()
    version = fields["Wersja"].strip()
    website = fields["Strona"].strip()
    if not 3 <= len(name) <= 55 or "\n" in name:
        raise ValueError("Invalid server name")
    if not 20 <= len(description) <= 400:
        raise ValueError("Invalid server description")
    if category not in database["categories"]:
        raise ValueError("Unsupported server category")
    if len(version) > 60 or "\n" in version:
        raise ValueError("Invalid version")
    if website:
        parsed = urlparse(website)
        if parsed.scheme != "https" or not parsed.hostname or len(website) > 240 or parsed.username or parsed.password:
            raise ValueError("Invalid website URL; HTTPS required")
    if not fields["Potwierdzenie"].startswith("Mam prawo zgłosić ten serwer."):
        raise ValueError("Missing ownership permission statement")
    address = valid_address(fields["Adres"])
    existing = database["items"]
    if any(x.get("address", "").lower() == address for x in existing):
        print("Address already published; no duplicate")
        return False
    record = {
        "id": hashlib.sha256(address.encode("utf-8")).hexdigest()[:16],
        "name": name,
        "address": address,
        "category": category,
        "version": version,
        "description": description,
        "website": website,
        "featured": False,
        "created_at": dt.datetime.now(dt.timezone.utc).date().isoformat(),
    }
    existing.append(record)
    existing.sort(key=lambda x: (not x.get("featured", False), x.get("name", "").casefold()))
    database["updated_at"] = dt.datetime.now(dt.timezone.utc).date().isoformat()
    return True


def main() -> None:
    event_file = os.getenv("GITHUB_EVENT_PATH")
    if not event_file:
        raise RuntimeError("This publisher requires the GitHub issue event payload")
    event = json.loads(Path(event_file).read_text(encoding="utf-8"))
    database = json.loads(DB.read_text(encoding="utf-8"))
    if database.get("schema_version") != 1 or not isinstance(database.get("items"), list):
        raise ValueError("Invalid catalogue schema")
    if publish(event, database):
        DB.write_text(json.dumps(database, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("Published approved Minecraft server to JSON")


if __name__ == "__main__":
    main()
