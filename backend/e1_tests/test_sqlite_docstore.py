import asyncio

import pytest

from sqlite_docstore import SQLiteDocumentStore


def run(coro):
    return asyncio.run(coro)


def test_sqlite_store_crud_and_unique_index(tmp_path):
    async def scenario():
        db = SQLiteDocumentStore(tmp_path / "test.db")
        await db.users.create_index("email", unique=True)
        await db.users.insert_one({"id": "u1", "email": "client@example.com", "points": 0})
        user = await db.users.find_one({"email": "client@example.com"}, {"_id": 0})
        assert user["id"] == "u1"

        await db.users.update_one(
            {"id": "u1"},
            {"$inc": {"points": 10}, "$push": {"wardrobe": {"slug": "tee"}}},
        )
        updated = await db.users.find_one({"id": "u1"})
        assert updated["points"] == 10
        assert updated["wardrobe"] == [{"slug": "tee"}]

        with pytest.raises((ValueError, Exception)):
            await db.users.insert_one({"id": "u2", "email": "client@example.com"})
        await db.close()

    run(scenario())


def test_sqlite_store_array_filter_update(tmp_path):
    async def scenario():
        db = SQLiteDocumentStore(tmp_path / "test.db")
        await db.products.insert_one({
            "slug": "hoodie",
            "colorways": [{"key": "black", "model3d": {"status": "draft"}}],
        })
        await db.products.update_one(
            {"slug": "hoodie"},
            {"$set": {"colorways.$[c].model3d": {"status": "published", "url": "/api/files/abc"}}},
            array_filters=[{"c.key": "black"}],
        )
        product = await db.products.find_one({"slug": "hoodie"})
        assert product["colorways"][0]["model3d"]["status"] == "published"
        await db.close()

    run(scenario())


def test_sqlite_store_sort_and_filter(tmp_path):
    async def scenario():
        db = SQLiteDocumentStore(tmp_path / "test.db")
        await db.products.insert_one({"slug": "a", "order": 2, "collection": "drop"})
        await db.products.insert_one({"slug": "b", "order": 1, "collection": "drop"})
        rows = await db.products.find({"collection": {"$in": ["drop"]}}).sort("order", 1).to_list(10)
        assert [row["slug"] for row in rows] == ["b", "a"]
        await db.close()

    run(scenario())
