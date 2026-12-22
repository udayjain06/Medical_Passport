from __future__ import annotations

from types import SimpleNamespace
from uuid import uuid4

import pytest
from app import document_storage
from app.config import Settings, settings
from cryptography.fernet import Fernet


class FakePrivateBlob:
    def __init__(self):
        self.objects: dict[str, bytes] = {}
        self.upload_options: list[dict[str, object]] = []

    def put_blob(self, pathname, body, **options):
        self.objects[pathname] = bytes(body)
        self.upload_options.append(options)
        return SimpleNamespace(pathname=pathname)

    def get_blob(self, pathname, *, access):
        assert access == "private"
        return SimpleNamespace(body=self.objects[pathname])

    def delete_blob(self, pathname):
        self.objects.pop(pathname, None)


def test_vercel_blob_storage_encrypts_reads_rotates_and_deletes(monkeypatch):
    profile_id, document_id = uuid4(), uuid4()
    old_key, new_key = Fernet.generate_key().decode(), Fernet.generate_key().decode()
    fake_blob = FakePrivateBlob()
    monkeypatch.setattr(settings, "document_storage_backend", "vercel_blob")
    monkeypatch.setattr(settings, "document_encryption_key", None)
    monkeypatch.setattr(settings, "document_encryption_keys", [old_key])
    monkeypatch.setattr(document_storage, "_blob_client", lambda: fake_blob)

    key = document_storage.save(profile_id, document_id, b"synthetic medical document")
    assert key == f"{profile_id}/{document_id}.blob"
    assert fake_blob.objects[key].startswith(b"MPENC1:")
    assert b"synthetic medical document" not in fake_blob.objects[key]
    assert fake_blob.upload_options == [
        {"access": "private", "add_random_suffix": False, "allow_overwrite": True}
    ]
    assert document_storage.read(profile_id, document_id) == b"synthetic medical document"

    monkeypatch.setattr(settings, "document_encryption_keys", [new_key, old_key])
    assert document_storage.reencrypt(profile_id, document_id) is True
    rotated = fake_blob.objects[key]
    assert Fernet(new_key.encode()).decrypt(rotated[len(b"MPENC1:") :])
    assert document_storage.read(profile_id, document_id) == b"synthetic medical document"

    document_storage.delete(profile_id, document_id)
    assert key not in fake_blob.objects


def test_vercel_environment_defaults_to_production_and_private_blob(monkeypatch):
    monkeypatch.delenv("APP_ENV", raising=False)
    monkeypatch.setenv("VERCEL_ENV", "preview")
    monkeypatch.setenv("BLOB_STORE_ID", "store_synthetic")
    from cryptography.fernet import Fernet

    values = {
        "_env_file": None,
        "secret_key": "synthetic-secret-" + "x" * 40,
        "database_url": "postgresql+psycopg://synthetic:synthetic@db.invalid/passport",
        "cookie_secure": True,
        "cors_origins": ["https://preview.example.invalid"],
        "public_app_url": "https://preview.example.invalid",
        "email_provider": "smtp",
        "smtp_host": "smtp.example.invalid",
        "malware_scan": "clamav",
        "redis_url": "redis://cache.example.invalid:6379/0",
        "trusted_proxy_count": 1,
        "document_encryption_key": Fernet.generate_key().decode(),
    }
    deployed = Settings(**values)
    assert deployed.app_env == "production"
    assert deployed.document_storage_backend == "vercel_blob"
    assert deployed.document_max_size_bytes == 4 * 1024 * 1024

    try:
        Settings(**values, app_env="development")
    except ValueError as error:
        assert "APP_ENV must be production" in str(error)
    else:
        raise AssertionError("Vercel Preview must reject development settings")

    with pytest.raises(ValueError, match="must not exceed 4 MiB"):
        Settings(**values, document_max_size_bytes=5 * 1024 * 1024)


def test_vercel_production_requires_connected_private_blob_store(monkeypatch):
    monkeypatch.setenv("VERCEL_ENV", "production")
    monkeypatch.delenv("BLOB_STORE_ID", raising=False)
    with pytest.raises(ValueError, match="BLOB_STORE_ID"):
        Settings(
            _env_file=None,
            app_env="production",
            secret_key="synthetic-secret-" + "x" * 40,
            database_url="postgresql+psycopg://synthetic:synthetic@db.invalid/passport",
            cookie_secure=True,
            cors_origins=["https://app.example.invalid"],
            public_app_url="https://app.example.invalid",
            email_provider="smtp",
            smtp_host="smtp.example.invalid",
            malware_scan="clamav",
            redis_url="redis://cache.example.invalid:6379/0",
            trusted_proxy_count=1,
            document_encryption_key=Fernet.generate_key().decode(),
        )
