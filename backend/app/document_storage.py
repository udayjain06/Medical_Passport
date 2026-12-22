from __future__ import annotations

from pathlib import Path
from uuid import UUID

from cryptography.fernet import Fernet, InvalidToken, MultiFernet

from app.config import settings
from app.crypto_storage import fernet

_MAGIC = b"MPENC1:"


def _fernet() -> MultiFernet | None:
    return fernet()


def _safe_path(profile_id: UUID, document_id: UUID) -> Path:
    root = settings.document_storage_path.resolve()
    target = (root / str(profile_id) / f"{document_id}.blob").resolve()
    if not target.is_relative_to(root):
        raise ValueError("Invalid storage path")
    return target


def _storage_key(profile_id: UUID, document_id: UUID) -> str:
    return f"{profile_id}/{document_id}.blob"


def _blob_client():
    from vercel.blob import sync as blob

    return blob


def _encode(data: bytes) -> bytes:
    encryption = _fernet()
    return _MAGIC + encryption.encrypt(data) if encryption else data


def _decode(raw: bytes) -> bytes:
    if not raw.startswith(_MAGIC):
        return raw  # legacy plaintext blob written before encryption was enabled
    encryption = _fernet()
    if encryption is None:
        raise RuntimeError("Encrypted document found but no DOCUMENT_ENCRYPTION_KEYS are set")
    try:
        return encryption.decrypt(raw[len(_MAGIC) :])
    except InvalidToken:
        raise RuntimeError("Document could not be decrypted with the configured key") from None


def _read_raw(profile_id: UUID, document_id: UUID) -> bytes:
    if settings.document_storage_backend == "vercel_blob":
        return _blob_client().get_blob(_storage_key(profile_id, document_id), access="private").body
    return _safe_path(profile_id, document_id).read_bytes()


def _write_raw(profile_id: UUID, document_id: UUID, data: bytes) -> str:
    key = _storage_key(profile_id, document_id)
    if settings.document_storage_backend == "vercel_blob":
        uploaded = _blob_client().put_blob(
            key,
            data,
            access="private",
            add_random_suffix=False,
            allow_overwrite=True,
        )
        return uploaded.pathname

    target = _safe_path(profile_id, document_id)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    return key


def save(profile_id: UUID, document_id: UUID, data: bytes) -> str:
    return _write_raw(profile_id, document_id, _encode(data))


def read(profile_id: UUID, document_id: UUID) -> bytes:
    return _decode(_read_raw(profile_id, document_id))


def reencrypt(profile_id: UUID, document_id: UUID) -> bool:
    """Re-encrypt a blob using the first configured key; plaintext legacy blobs are included."""
    encryption = _fernet()
    if encryption is None:
        raise RuntimeError("DOCUMENT_ENCRYPTION_KEYS must be set before rotating files")
    raw = _read_raw(profile_id, document_id)
    if raw.startswith(_MAGIC):
        encrypted = raw[len(_MAGIC) :]
        try:
            Fernet(settings.get_document_encryption_keys()[0].encode()).decrypt(encrypted)
            return False
        except InvalidToken:
            try:
                rotated = encryption.rotate(encrypted)
            except InvalidToken:
                raise RuntimeError(
                    "Document could not be decrypted with the configured keys"
                ) from None
            updated = _MAGIC + rotated
    else:
        updated = _MAGIC + encryption.encrypt(raw)

    if settings.document_storage_backend == "vercel_blob":
        _write_raw(profile_id, document_id, updated)
    else:
        target = _safe_path(profile_id, document_id)
        temporary = target.with_suffix(".blob.tmp")
        temporary.write_bytes(updated)
        temporary.replace(target)
    return True


def delete(profile_id: UUID, document_id: UUID) -> None:
    if settings.document_storage_backend == "vercel_blob":
        _blob_client().delete_blob(_storage_key(profile_id, document_id))
        return
    target = _safe_path(profile_id, document_id)
    if target.exists():
        target.unlink()
        try:
            target.parent.rmdir()
        except OSError:
            pass
