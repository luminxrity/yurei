"""SQLite-backed document store used by YUREI.

It deliberately exposes the small asynchronous Mongo-style API used by the
existing application, so the HTTP contract can remain unchanged while local
development no longer requires a database server.
"""
from __future__ import annotations

import json
import re
import sqlite3
import threading
import uuid
from copy import deepcopy
from pathlib import Path
from typing import Any


def _get(doc: dict, path: str):
    value: Any = doc
    for part in path.split("."):
        if isinstance(value, list):
            try:
                value = value[int(part)]
            except (ValueError, IndexError):
                return None
        elif isinstance(value, dict):
            value = value.get(part)
        else:
            return None
    return value


def _matches_value(actual, expected):
    if isinstance(expected, dict) and any(str(k).startswith("$") for k in expected):
        for op, value in expected.items():
            if op == "$ne" and actual == value:
                return False
            if op == "$in" and actual not in value:
                return False
            if op == "$nin" and actual in value:
                return False
            if op == "$exists" and ((actual is not None) != bool(value)):
                return False
            if op == "$gt" and not (actual is not None and actual > value):
                return False
            if op == "$gte" and not (actual is not None and actual >= value):
                return False
            if op == "$lt" and not (actual is not None and actual < value):
                return False
            if op == "$lte" and not (actual is not None and actual <= value):
                return False
        return True
    return actual == expected


def _matches(doc: dict, query: dict | None):
    for key, expected in (query or {}).items():
        if key == "$or":
            if not any(_matches(doc, item) for item in expected):
                return False
        elif key == "$and":
            if not all(_matches(doc, item) for item in expected):
                return False
        elif not _matches_value(_get(doc, key), expected):
            return False
    return True


def _project(doc: dict, projection):
    if not projection:
        return deepcopy(doc)
    included = [k for k, v in projection.items() if v and k != "_id"]
    excluded = [k for k, v in projection.items() if not v]
    if included:
        out = {}
        for key in included:
            value = _get(doc, key)
            if value is not None:
                out[key] = deepcopy(value)
        if projection.get("_id", 1) and "_id" in doc:
            out["_id"] = doc["_id"]
        return out
    out = deepcopy(doc)
    for key in excluded:
        out.pop(key, None)
    return out


def _set_path(doc, path, value):
    parts = path.split(".")
    target = doc
    for part in parts[:-1]:
        if part.startswith("$["):
            return
        target = target.setdefault(part, {})
    target[parts[-1]] = deepcopy(value)


class Cursor:
    def __init__(self, docs):
        self.docs = docs

    def sort(self, key, direction=1):
        if isinstance(key, list):
            for field, order in reversed(key):
                self.docs.sort(key=lambda d: (_get(d, field) is None, _get(d, field)), reverse=order < 0)
        else:
            self.docs.sort(key=lambda d: (_get(d, key) is None, _get(d, key)), reverse=direction < 0)
        return self

    async def to_list(self, length=None):
        values = self.docs if length is None else self.docs[:length]
        return deepcopy(values)

    def __aiter__(self):
        self._iter = iter(self.docs)
        return self

    async def __anext__(self):
        try:
            return deepcopy(next(self._iter))
        except StopIteration:
            raise StopAsyncIteration


class SQLiteCollection:
    def __init__(self, store, name):
        self.store, self.name = store, name

    def _all(self):
        rows = self.store.connection.execute(
            "SELECT doc FROM documents WHERE collection = ?", (self.name,)
        ).fetchall()
        return [json.loads(row[0]) for row in rows]

    def _write(self, doc):
        payload = json.dumps(doc, ensure_ascii=False, separators=(",", ":"), default=str)
        self.store.connection.execute(
            "INSERT INTO documents(collection, id, doc) VALUES(?, ?, ?) "
            "ON CONFLICT(collection, id) DO UPDATE SET doc=excluded.doc",
            (self.name, str(doc["_id"]), payload),
        )

    def _check_unique(self, doc, excluding=None):
        for field in self.store.unique.get(self.name, []):
            value = _get(doc, field)
            if value is None:
                continue
            for other in self._all():
                if excluding is not None and other.get("_id") == excluding:
                    continue
                if _get(other, field) == value:
                    raise ValueError(f"Valeur déjà utilisée pour {self.name}.{field}")

    async def create_index(self, field, unique=False, **kwargs):
        if not re.fullmatch(r"[A-Za-z0-9_.]+", field) or not re.fullmatch(r"[A-Za-z0-9_]+", self.name):
            raise ValueError("Nom d'index SQLite invalide")
        path = "$." + ".".join(f'"{part}"' for part in field.split("."))
        index_name = f"idx_{'unique_' if unique else ''}{self.name}_{field.replace('.', '_')}"
        with self.store.lock, self.store.connection:
            if unique:
                try:
                    self.store.connection.execute(
                        f'CREATE UNIQUE INDEX IF NOT EXISTS "{index_name}" '
                        f'ON documents(json_extract(doc, \'{path}\')) '
                        f'WHERE collection=\'{self.name}\' AND json_type(doc, \'{path}\') IS NOT NULL '
                        f'AND json_type(doc, \'{path}\') != \'null\''
                    )
                except sqlite3.IntegrityError as exc:
                    raise ValueError(f"Index unique impossible : doublon dans {self.name}.{field}") from exc
                self.store.unique.setdefault(self.name, set()).add(field)
            else:
                self.store.connection.execute(
                    f'CREATE INDEX IF NOT EXISTS "{index_name}" '
                    f'ON documents(json_extract(doc, \'{path}\')) WHERE collection=\'{self.name}\''
                )
        return field

    async def find_one(self, query=None, projection=None):
        with self.store.lock:
            for doc in self._all():
                if _matches(doc, query):
                    return _project(doc, projection)
        return None

    def find(self, query=None, projection=None):
        with self.store.lock:
            docs = [_project(d, projection) for d in self._all() if _matches(d, query)]
        return Cursor(docs)

    async def insert_one(self, doc):
        item = deepcopy(doc)
        item.setdefault("_id", uuid.uuid4().hex)
        with self.store.lock, self.store.connection:
            self._check_unique(item)
            self._write(item)
        return type("InsertResult", (), {"inserted_id": item["_id"]})()

    def _apply_update(self, doc, update, array_filters=None, inserting=False):
        if not any(str(k).startswith("$") for k in update):
            replacement = deepcopy(update)
            replacement.setdefault("_id", doc.get("_id", uuid.uuid4().hex))
            return replacement
        for op, values in update.items():
            if op == "$set" or (op == "$setOnInsert" and inserting):
                for path, value in values.items():
                    if ".$[" in path:
                        root, tail = path.split(".$[", 1)
                        token, field = tail.split("].", 1)
                        criteria = next((f for f in (array_filters or []) if any(k.startswith(token + ".") for k in f)), {})
                        tests = {k[len(token)+1:]: v for k, v in criteria.items()}
                        for element in _get(doc, root) or []:
                            if _matches(element, tests):
                                _set_path(element, field, value)
                    else:
                        _set_path(doc, path, value)
            elif op == "$inc":
                for path, value in values.items():
                    _set_path(doc, path, (_get(doc, path) or 0) + value)
            elif op == "$push":
                for path, value in values.items():
                    current = _get(doc, path)
                    if not isinstance(current, list):
                        current = []
                    if isinstance(value, dict) and "$each" in value:
                        current.extend(deepcopy(value["$each"]))
                    else:
                        current.append(deepcopy(value))
                    _set_path(doc, path, current)
            elif op == "$addToSet":
                for path, value in values.items():
                    current = _get(doc, path)
                    if not isinstance(current, list):
                        current = []
                    additions = value.get("$each", []) if isinstance(value, dict) and "$each" in value else [value]
                    for item in additions:
                        if item not in current:
                            current.append(deepcopy(item))
                    _set_path(doc, path, current)
            elif op == "$unset":
                for path in values:
                    parts = path.split(".")
                    target = doc
                    for part in parts[:-1]:
                        target = target.get(part, {}) if isinstance(target, dict) else {}
                    if isinstance(target, dict):
                        target.pop(parts[-1], None)
        return doc

    async def update_one(self, query, update, upsert=False, array_filters=None, **kwargs):
        with self.store.lock, self.store.connection:
            for doc in self._all():
                if _matches(doc, query):
                    changed = self._apply_update(doc, update, array_filters)
                    self._check_unique(changed, excluding=doc["_id"])
                    self._write(changed)
                    return type("UpdateResult", (), {"matched_count": 1, "modified_count": 1, "upserted_id": None})()
            if upsert:
                seed = {k: v for k, v in query.items() if not (isinstance(v, dict) and any(str(x).startswith("$") for x in v))}
                seed.setdefault("_id", uuid.uuid4().hex)
                created = self._apply_update(seed, update, inserting=True)
                self._check_unique(created)
                self._write(created)
                return type("UpdateResult", (), {"matched_count": 0, "modified_count": 0, "upserted_id": created["_id"]})()
        return type("UpdateResult", (), {"matched_count": 0, "modified_count": 0, "upserted_id": None})()

    async def find_one_and_update(self, query, update, upsert=False, return_document=True, **kwargs):
        with self.store.lock, self.store.connection:
            for doc in self._all():
                if _matches(doc, query):
                    changed = self._apply_update(doc, update)
                    self._check_unique(changed, excluding=doc["_id"])
                    self._write(changed)
                    return deepcopy(changed if return_document else doc)
            if upsert:
                seed = {k: v for k, v in query.items() if not (isinstance(v, dict) and any(str(x).startswith("$") for x in v))}
                seed.setdefault("_id", uuid.uuid4().hex)
                created = self._apply_update(seed, update, inserting=True)
                self._check_unique(created)
                self._write(created)
                return deepcopy(created)
        return None

    async def replace_one(self, query, replacement, upsert=False, **kwargs):
        with self.store.lock:
            current = next((d for d in self._all() if _matches(d, query)), None)
        if current:
            item = deepcopy(replacement)
            item["_id"] = current["_id"]
            return await self.update_one(query, item, upsert=False)
        return await self.update_one(query, replacement, upsert=upsert)

    async def delete_one(self, query):
        with self.store.lock, self.store.connection:
            for doc in self._all():
                if _matches(doc, query):
                    self.store.connection.execute(
                        "DELETE FROM documents WHERE collection=? AND id=?",
                        (self.name, str(doc["_id"])),
                    )
                    return type("DeleteResult", (), {"deleted_count": 1})()
        return type("DeleteResult", (), {"deleted_count": 0})()

    async def delete_many(self, query):
        count = 0
        with self.store.lock, self.store.connection:
            for doc in self._all():
                if _matches(doc, query):
                    self.store.connection.execute(
                        "DELETE FROM documents WHERE collection=? AND id=?",
                        (self.name, str(doc["_id"])),
                    )
                    count += 1
        return type("DeleteResult", (), {"deleted_count": count})()

    async def count_documents(self, query):
        with self.store.lock:
            return sum(1 for doc in self._all() if _matches(doc, query))


class SQLiteDocumentStore:
    def __init__(self, path):
        target = Path(path)
        if not target.is_absolute():
            target = Path(__file__).resolve().parent / target
        target.parent.mkdir(parents=True, exist_ok=True)
        self.lock = threading.RLock()
        self.unique = {}
        self.connection = sqlite3.connect(str(target), timeout=30, check_same_thread=False)
        self.connection.execute("PRAGMA journal_mode=WAL")
        self.connection.execute("PRAGMA foreign_keys=ON")
        self.connection.execute("PRAGMA busy_timeout=30000")
        self.connection.execute(
            "CREATE TABLE IF NOT EXISTS documents (collection TEXT NOT NULL, id TEXT NOT NULL, "
            "doc TEXT NOT NULL, PRIMARY KEY(collection, id))"
        )
        self.connection.execute(
            "CREATE INDEX IF NOT EXISTS idx_documents_collection ON documents(collection)"
        )
        self.connection.commit()

    def __getattr__(self, name):
        if name.startswith("_"):
            raise AttributeError(name)
        return SQLiteCollection(self, name)

    async def close(self):
        with self.lock:
            self.connection.close()
