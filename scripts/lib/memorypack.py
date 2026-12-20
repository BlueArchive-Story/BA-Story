from __future__ import annotations

import json
import struct
import types

from dataclasses import fields, is_dataclass
from enum import IntEnum
from typing import Any, Optional, Union, get_args, get_origin, get_type_hints


# ============================================================
# Exception
# ============================================================


class MemoryPackError(Exception):
    """MemoryPack error."""


class MemoryPackEOFError(MemoryPackError):
    """Unexpected end of MemoryPack data."""


# ============================================================
# Special Integer Types
# ============================================================

# 使用独立类型表示 C# int32。
#
# Python:
#     Int32
#
# C#:
#     int
#
# 而普通 Python int 在本项目中继续按照 C# long 处理。
#
# 不直接 import memorypack_structures，避免循环依赖。


def _is_int32_type(tp) -> bool:
    """
    判断是否为 memorypack_structures.Int32。

    Int32 是 typing.NewType 创建出来的函数，
    因此通过 __name__ / __supertype__ 判断。
    """
    return (
        getattr(tp, "__name__", None) == "Int32"
        and getattr(tp, "__supertype__", None) is int
    )


# ============================================================
# Writer
# ============================================================


class Writer:

    def __init__(self):
        self.data = bytearray()

    # --------------------------------------------------------
    # Raw
    # --------------------------------------------------------

    def write(self, value: bytes):
        self.data.extend(value)

    # --------------------------------------------------------
    # Primitive
    # --------------------------------------------------------

    def byte(self, value: int):
        self.data.append(value & 0xFF)

    def bool(self, value: bool):
        self.byte(1 if value else 0)

    def int32(self, value: int):
        self.write(struct.pack("<i", int(value)))

    def uint32(self, value: int):
        self.write(struct.pack("<I", int(value)))

    def int64(self, value: int):
        self.write(struct.pack("<q", int(value)))

    def uint64(self, value: int):
        self.write(struct.pack("<Q", int(value)))

    def float32(self, value: float):
        self.write(struct.pack("<f", float(value)))

    def float64(self, value: float):
        self.write(struct.pack("<d", float(value)))

    # --------------------------------------------------------

    def bytes(self) -> bytes:
        return bytes(self.data)


# ============================================================
# Reader
# ============================================================


class Reader:

    def __init__(self, data: bytes):
        self.data = memoryview(data)
        self.offset = 0

    # --------------------------------------------------------

    def remaining(self) -> int:
        return len(self.data) - self.offset

    # --------------------------------------------------------

    def read(self, size: int) -> bytes:
        if size < 0:
            raise MemoryPackError(f"Negative read size: {size}")

        end = self.offset + size

        if end > len(self.data):
            raise MemoryPackEOFError(
                "Unexpected EOF: "
                f"offset={self.offset}, "
                f"need={size}, "
                f"remaining={self.remaining()}"
            )

        result = self.data[self.offset:end].tobytes()
        self.offset = end
        return result

    # --------------------------------------------------------

    def byte(self) -> int:
        return self.read(1)[0]

    def bool(self) -> bool:
        return self.byte() != 0

    def int32(self) -> int:
        return struct.unpack("<i", self.read(4))[0]

    def uint32(self) -> int:
        return struct.unpack("<I", self.read(4))[0]

    def int64(self) -> int:
        return struct.unpack("<q", self.read(8))[0]

    def uint64(self) -> int:
        return struct.unpack("<Q", self.read(8))[0]

    def float32(self) -> float:
        return struct.unpack("<f", self.read(4))[0]

    def float64(self) -> float:
        return struct.unpack("<d", self.read(8))[0]


# ============================================================
# MemoryPack
# ============================================================


class MemoryPack:

    # ========================================================
    # Public API
    # ========================================================

    @classmethod
    def serialize(cls, value: Any) -> bytes:
        writer = Writer()
        cls._write_value(writer, type(value), value)
        return writer.bytes()

    pack = serialize

    # --------------------------------------------------------

    @classmethod
    def deserialize(cls, data: bytes, target_type):
        target_type = cls._resolve_type(target_type)
        reader = Reader(data)
        result = cls._read_value(reader, target_type)

        if reader.remaining() != 0:
            raise MemoryPackError(
                "Trailing data: "
                f"{reader.remaining()} bytes "
                f"at offset {reader.offset}"
            )

        return result

    unpack = deserialize

    # --------------------------------------------------------

    @classmethod
    def load(cls, filename: str, target_type):
        with open(filename, "rb") as f:
            data = f.read()

        return cls.deserialize(data, target_type)

    # --------------------------------------------------------

    @classmethod
    def dump(cls, filename: str, value: Any):
        data = cls.serialize(value)

        with open(filename, "wb") as f:
            f.write(data)

    # ========================================================
    # Type Resolution
    # ========================================================

    @staticmethod
    def _resolve_type(tp):
        if isinstance(tp, str):
            raise MemoryPackError(f"Unresolved type annotation: {tp!r}")

        return tp

    # ========================================================
    # Optional
    # ========================================================

    @staticmethod
    def _is_optional(tp):
        origin = get_origin(tp)

        if origin in (Union, types.UnionType):
            args = get_args(tp)
            return type(None) in args and len(args) == 2

        return False

    # --------------------------------------------------------

    @staticmethod
    def _optional_type(tp):
        for arg in get_args(tp):
            if arg is not type(None):
                return arg

        return Any

    # ========================================================
    # List
    # ========================================================

    @staticmethod
    def _is_list(tp):
        origin = get_origin(tp)
        return origin in (list, tuple)

    # --------------------------------------------------------

    @staticmethod
    def _list_type(tp):
        args = get_args(tp)
        return args[0] if args else Any

    # ========================================================
    # Dictionary
    # ========================================================

    @staticmethod
    def _is_dict(tp):
        origin = get_origin(tp)
        return origin is dict or tp is dict

    # --------------------------------------------------------

    @staticmethod
    def _dict_types(tp):
        args = get_args(tp)

        if len(args) == 2:
            return args[0], args[1]

        return Any, Any

    # ========================================================
    # String
    # ========================================================

    @classmethod
    def _write_string(cls, w: Writer, value: Optional[str]):
        if value is None:
            w.int32(-1)
            return

        if value == "":
            w.int32(0)
            return

        encoded = value.encode("utf-8")
        utf8_length = len(encoded)
        utf16_length = len(value.encode("utf-16-le")) // 2

        w.int32(~utf8_length)
        w.int32(utf16_length)
        w.write(encoded)

    # --------------------------------------------------------

    @classmethod
    def _read_string(cls, r: Reader):
        first = r.int32()

        if first == -1:
            return None

        if first == 0:
            return ""

        if first < -1:
            byte_length = ~first

            if byte_length < 0:
                raise MemoryPackError(f"Invalid string byte length: {byte_length}")

            r.int32()
            raw = r.read(byte_length)

            try:
                return raw.decode("utf-8")
            except UnicodeDecodeError as e:
                raise MemoryPackError(f"Invalid UTF-8 string: {e}") from e

        raise MemoryPackError(f"Invalid MemoryPack string header: {first}")

    # ========================================================
    # Collection
    # ========================================================

    @staticmethod
    def _write_collection_length(w: Writer, length: Optional[int]):
        if length is None:
            w.int32(-1)
        else:
            w.int32(int(length))

    # --------------------------------------------------------

    @staticmethod
    def _read_collection_length(r: Reader):
        length = r.int32()

        if length == -1:
            return None

        if length < -1:
            raise MemoryPackError(f"Invalid collection length: {length}")

        return length

    # ========================================================
    # Object
    # ========================================================

    @classmethod
    def _write_object(cls, w: Writer, tp, value):
        if value is None:
            w.byte(0xFF)
            return

        if not is_dataclass(value):
            raise MemoryPackError(f"{tp!r} is not a dataclass")

        obj_fields = fields(value)
        member_count = len(obj_fields)

        if member_count > 249:
            raise MemoryPackError(f"Too many object fields: {member_count}")

        # MemoryPack object header：首字节为成员数量；Reader 也按此格式读取。
        w.byte(member_count)

        try:
            hints = get_type_hints(tp)
        except Exception:
            hints = {}

        for f in obj_fields:
            field_type = hints.get(f.name, f.type)
            field_type = cls._resolve_type(field_type)
            field_value = getattr(value, f.name)

            cls._write_value(
                w,
                field_type,
                field_value,
            )

    # --------------------------------------------------------

    @classmethod
    def _read_object(cls, r: Reader, tp):
        start_offset = r.offset
        header = r.byte()

        if header == 0xFF:
            return None

        if header == 0xFA:
            raise MemoryPackError("Circular reference is not supported.")

        if header > 249:
            raise MemoryPackError(f"Invalid object header: {header}")

        obj_fields = fields(tp)
        expected = len(obj_fields)

        # BundlePatchPack 旧版本有 6 个成员；Unity 6000 新增两个 Int64[]，
        # 只允许该类型按追加字段规则向后兼容，其他类型仍严格校验字段数。
        legacy_count = 6 if tp.__name__ == "BundlePatchPack" and expected == 8 else None
        if header != expected and header != legacy_count:
            raise MemoryPackError(
                f"{tp.__name__}: "
                f"expected {expected} fields"
                + (f" or legacy {legacy_count}" if legacy_count is not None else "")
                + f", got {header}, object_offset={start_offset}"
            )

        try:
            hints = get_type_hints(tp)
        except Exception as e:
            raise MemoryPackError(
                f"Cannot resolve type hints "
                f"for {tp}: {e}"
            ) from e

        values = {}

        for index, f in enumerate(obj_fields):
            if index >= header:
                # 旧版 BundlePatchPack 缺少尾部新增字段，使用 dataclass 默认值。
                continue
            field_type = hints.get(f.name, f.type)
            field_type = cls._resolve_type(field_type)
            values[f.name] = cls._read_value(r, field_type)

        return tp(**values)

    # ========================================================
    # Write Value
    # ========================================================

    @classmethod
    def _write_value(cls, w: Writer, tp, value):
        tp = cls._resolve_type(tp)

        # ----------------------------------------------------
        # Optional
        # ----------------------------------------------------

        if cls._is_optional(tp):
            inner = cls._optional_type(tp)

            if value is None:
                if inner is str:
                    cls._write_string(w, None)
                    return

                if cls._is_list(inner):
                    cls._write_collection_length(w, None)
                    return

                if cls._is_dict(inner):
                    cls._write_collection_length(w, None)
                    return

                if isinstance(inner, type) and is_dataclass(inner):
                    w.byte(0xFF)
                    return

                raise MemoryPackError(
                    f"Cannot serialize None as {tp!r}"
                )

            cls._write_value(w, inner, value)
            return

        # ----------------------------------------------------
        # None
        # ----------------------------------------------------

        if value is None:
            if tp is str:
                cls._write_string(w, None)
                return

            if cls._is_list(tp):
                cls._write_collection_length(w, None)
                return

            if cls._is_dict(tp):
                cls._write_collection_length(w, None)
                return

            if (
                isinstance(tp, type)
                and is_dataclass(tp)
            ):
                w.byte(0xFF)
                return

            raise MemoryPackError(
                f"Cannot serialize None as {tp!r}"
            )

        # ----------------------------------------------------
        # Int32
        #
        # C# int
        # 4 bytes
        # ----------------------------------------------------

        if _is_int32_type(tp):
            w.int32(value)
            return

        # ----------------------------------------------------
        # Enum
        # ----------------------------------------------------

        if (
            isinstance(tp, type)
            and issubclass(tp, IntEnum)
        ):
            w.int32(int(value))
            return

        # ----------------------------------------------------
        # Bool
        # ----------------------------------------------------

        if tp is bool:
            w.bool(value)
            return

        # ----------------------------------------------------
        # Int64
        #
        # 普通 Python int
        # 当前项目对应 C# long
        # ----------------------------------------------------

        if tp is int:
            w.int64(value)
            return

        # ----------------------------------------------------
        # Float
        # ----------------------------------------------------

        if tp is float:
            w.float64(value)
            return

        # ----------------------------------------------------
        # String
        # ----------------------------------------------------

        if tp is str:
            cls._write_string(w, value)
            return

        # ----------------------------------------------------
        # List
        # ----------------------------------------------------

        if cls._is_list(tp):
            item_type = cls._list_type(tp)
            cls._write_collection_length(w, len(value))

            for item in value:
                cls._write_value(w, item_type, item)

            return

        # ----------------------------------------------------
        # Dictionary
        # ----------------------------------------------------

        if cls._is_dict(tp):
            key_type, value_type = cls._dict_types(tp)
            cls._write_collection_length(w, len(value))

            for key, item in value.items():
                cls._write_value(w, key_type, key)
                cls._write_value(w, value_type, item)

            return

        # ----------------------------------------------------
        # Dataclass
        # ----------------------------------------------------

        if (
            isinstance(tp, type)
            and is_dataclass(tp)
        ):
            cls._write_object(w, tp, value)
            return

        raise MemoryPackError(f"Unsupported type: {tp!r}")

    # ========================================================
    # Read Value
    # ========================================================

    @classmethod
    def _read_value(cls, r: Reader, tp):
        tp = cls._resolve_type(tp)

        # ----------------------------------------------------
        # Optional
        # ----------------------------------------------------

        if cls._is_optional(tp):
            inner = cls._optional_type(tp)
            return cls._read_value(r, inner)

        # ----------------------------------------------------
        # Int32
        #
        # C# int
        # 4 bytes
        # ----------------------------------------------------

        if _is_int32_type(tp):
            return r.int32()

        # ----------------------------------------------------
        # Enum
        # ----------------------------------------------------

        if (
            isinstance(tp, type)
            and issubclass(tp, IntEnum)
        ):
            value = r.int32()

            try:
                return tp(value)
            except ValueError:
                return value

        # ----------------------------------------------------
        # Bool
        # ----------------------------------------------------

        if tp is bool:
            return r.bool()

        # ----------------------------------------------------
        # Int64
        #
        # C# long
        # 8 bytes
        # ----------------------------------------------------

        if tp is int:
            return r.int64()

        # ----------------------------------------------------
        # Float
        # ----------------------------------------------------

        if tp is float:
            return r.float64()

        # ----------------------------------------------------
        # String
        # ----------------------------------------------------

        if tp is str:
            return cls._read_string(r)

        # ----------------------------------------------------
        # List
        # ----------------------------------------------------

        if cls._is_list(tp):
            item_type = cls._list_type(tp)
            length = cls._read_collection_length(r)

            if length is None:
                return None

            result = []

            for _ in range(length):
                result.append(cls._read_value(r, item_type))

            return result

        # ----------------------------------------------------
        # Dictionary
        # ----------------------------------------------------

        if cls._is_dict(tp):
            key_type, value_type = cls._dict_types(tp)
            length = cls._read_collection_length(r)

            if length is None:
                return None

            result = {}

            for _ in range(length):
                key = cls._read_value(r, key_type)
                value = cls._read_value(r, value_type)
                result[key] = value

            return result

        # ----------------------------------------------------
        # Dataclass
        # ----------------------------------------------------

        if (
            isinstance(tp, type)
            and is_dataclass(tp)
        ):
            return cls._read_object(r, tp)

        raise MemoryPackError(f"Unsupported type: {tp!r}")

    @classmethod
    def serialize_json(cls, value: Any, schema: dict) -> bytes:
        writer = Writer()
        cls._write_json_value(writer, value, schema)
        return writer.bytes()

    @classmethod
    def deserialize_json(cls, data: bytes, schema: dict):
        reader = Reader(data)
        value = cls._read_json_value(reader, schema)
        if reader.remaining() != 0:
            raise MemoryPackError(f"Trailing data: {reader.remaining()} bytes at offset {reader.offset}")
        return value

    @classmethod
    def _schema_matches_json(cls, value, schema: dict) -> bool:
        schema_type = schema.get("type")
        if schema_type == "optional":
            return value is None or cls._schema_matches_json(value, schema["inner"])
        if schema_type == "union":
            return any(cls._schema_matches_json(value, variant) for variant in schema["variants"])
        if schema_type == "null":
            return value is None
        if schema_type == "bool":
            return isinstance(value, bool)
        if schema_type in ("int32", "int64"):
            return isinstance(value, int) and not isinstance(value, bool)
        if schema_type == "float64":
            return isinstance(value, (int, float)) and not isinstance(value, bool)
        if schema_type == "string":
            return isinstance(value, str)
        if schema_type == "array":
            return isinstance(value, list)
        if schema_type == "object":
            if not isinstance(value, dict):
                return False
            fields_schema = schema["fields"]
            fields_by_name = {field["name"]: field for field in fields_schema}
            if any(key not in fields_by_name for key in value):
                return False
            for field in fields_schema:
                name = field["name"]
                if name not in value:
                    if not field.get("optional", False):
                        return False
                elif not cls._schema_matches_json(value[name], field["schema"]):
                    return False
            return True
        if schema_type == "map":
            return isinstance(value, dict) and all(cls._schema_matches_json(item, schema["value"]) for item in value.values())
        if schema_type == "any":
            return True
        return False

    @classmethod
    def _write_json_any(cls, writer: Writer, value):
        if value is None:
            writer.byte(0)
        elif isinstance(value, bool):
            writer.byte(2 if value else 1)
        elif isinstance(value, int):
            if -(2 ** 31) <= value < 2 ** 31:
                writer.byte(3)
                writer.int32(value)
            else:
                writer.byte(4)
                writer.int64(value)
        elif isinstance(value, float):
            writer.byte(5)
            writer.float64(value)
        elif isinstance(value, str):
            writer.byte(6)
            cls._write_string(writer, value)
        elif isinstance(value, list):
            writer.byte(7)
            writer.int32(len(value))
            for item in value:
                cls._write_json_any(writer, item)
        elif isinstance(value, dict):
            writer.byte(8)
            writer.int32(len(value))
            for key, item in value.items():
                cls._write_string(writer, str(key))
                cls._write_json_any(writer, item)
        else:
            raise MemoryPackError(f"Unsupported JSON value: {type(value).__name__}")

    @classmethod
    def _write_json_value(cls, writer: Writer, value, schema: dict):
        schema_type = schema.get("type")
        if schema_type == "optional":
            writer.bool(value is not None)
            if value is not None:
                cls._write_json_value(writer, value, schema["inner"])
            return
        if schema_type == "union":
            variants = schema["variants"]
            for index, variant in enumerate(variants):
                if cls._schema_matches_json(value, variant):
                    writer.byte(index)
                    cls._write_json_value(writer, value, variant)
                    return
            raise MemoryPackError(f"JSON value does not match union schema: {value!r}")
        if schema_type == "null":
            if value is not None:
                raise MemoryPackError("Expected null JSON value")
            return
        if schema_type == "bool":
            writer.bool(value)
            return
        if schema_type == "int32":
            writer.int32(value)
            return
        if schema_type == "int64":
            writer.int64(value)
            return
        if schema_type == "float64":
            writer.float64(value)
            return
        if schema_type == "string":
            cls._write_string(writer, value)
            return
        if schema_type == "array":
            cls._write_collection_length(writer, len(value))
            item_schema = schema["item"]
            for item in value:
                cls._write_json_value(writer, item, item_schema)
            return
        if schema_type == "object":
            fields_schema = schema["fields"]
            if len(fields_schema) > 249:
                raise MemoryPackError(f"Too many JSON object fields: {len(fields_schema)}")
            writer.byte(len(fields_schema))
            for field_schema in fields_schema:
                name = field_schema["name"]
                if name not in value:
                    if not field_schema.get("optional", False):
                        raise MemoryPackError(f"Missing required JSON object field: {name}")
                    writer.bool(False)
                    continue
                if field_schema.get("optional", False):
                    writer.bool(True)
                cls._write_json_value(writer, value[name], field_schema["schema"])
            return
        if schema_type == "map":
            cls._write_collection_length(writer, len(value))
            value_schema = schema["value"]
            for key, item in value.items():
                cls._write_string(writer, str(key))
                cls._write_json_value(writer, item, value_schema)
            return
        if schema_type == "any":
            cls._write_json_any(writer, value)
            return
        raise MemoryPackError(f"Unsupported JSON schema type: {schema_type!r}")

    @classmethod
    def _read_json_any(cls, reader: Reader):
        tag = reader.byte()
        if tag == 0:
            return None
        if tag == 1:
            return False
        if tag == 2:
            return True
        if tag == 3:
            return reader.int32()
        if tag == 4:
            return reader.int64()
        if tag == 5:
            return reader.float64()
        if tag == 6:
            return cls._read_string(reader)
        if tag == 7:
            length = cls._read_collection_length(reader)
            return [cls._read_json_any(reader) for _ in range(length or 0)]
        if tag == 8:
            length = reader.int32()
            if length < 0:
                raise MemoryPackError(f"Invalid JSON object length: {length}")
            return {cls._read_string(reader): cls._read_json_any(reader) for _ in range(length)}
        raise MemoryPackError(f"Invalid dynamic JSON tag: {tag}")

    @classmethod
    def _read_json_value(cls, reader: Reader, schema: dict):
        schema_type = schema.get("type")
        if schema_type == "optional":
            return cls._read_json_value(reader, schema["inner"]) if reader.bool() else None
        if schema_type == "union":
            variants = schema["variants"]
            index = reader.byte()
            if index >= len(variants):
                raise MemoryPackError(f"Invalid JSON union variant: {index}")
            return cls._read_json_value(reader, variants[index])
        if schema_type == "null":
            return None
        if schema_type == "bool":
            return reader.bool()
        if schema_type == "int32":
            return reader.int32()
        if schema_type == "int64":
            return reader.int64()
        if schema_type == "float64":
            return reader.float64()
        if schema_type == "string":
            return cls._read_string(reader)
        if schema_type == "array":
            length = cls._read_collection_length(reader)
            if length is None:
                return None
            return [cls._read_json_value(reader, schema["item"]) for _ in range(length)]
        if schema_type == "object":
            header = reader.byte()
            if header == 0xFF:
                return None
            fields_schema = schema["fields"]
            if header != len(fields_schema):
                raise MemoryPackError(f"JSON object field count mismatch: expected {len(fields_schema)}, got {header}")
            result = {}
            for field_schema in fields_schema:
                if field_schema.get("optional", False) and not reader.bool():
                    continue
                result[field_schema["name"]] = cls._read_json_value(reader, field_schema["schema"])
            return result
        if schema_type == "map":
            length = cls._read_collection_length(reader)
            if length is None:
                return None
            value_schema = schema["value"]
            return {cls._read_string(reader): cls._read_json_value(reader, value_schema) for _ in range(length)}
        if schema_type == "any":
            return cls._read_json_any(reader)
        raise MemoryPackError(f"Unsupported JSON schema type: {schema_type!r}")

    # ========================================================
    # JSON
    # ========================================================

    @classmethod
    def to_dict(cls, value):
        if value is None:
            return None

        if isinstance(value, IntEnum):
            return int(value)

        if is_dataclass(value):
            return {
                f.name: cls.to_dict(getattr(value, f.name))
                for f in fields(value)
            }

        if isinstance(value, dict):
            return {
                str(key): cls.to_dict(item)
                for key, item in value.items()
            }

        if isinstance(value, (list, tuple)):
            return [
                cls.to_dict(item)
                for item in value
            ]

        return value

    # --------------------------------------------------------

    @classmethod
    def to_json(cls, value, *, indent=4):
        return json.dumps(
            cls.to_dict(value),
            ensure_ascii=False,
            indent=indent,
        )

    # ========================================================
    # JSON -> Object
    # ========================================================

    @classmethod
    def from_dict(cls, data, tp):
        tp = cls._resolve_type(tp)

        if data is None:
            return None

        # ----------------------------------------------------
        # Int32
        # ----------------------------------------------------

        if _is_int32_type(tp):
            return int(data)

        # ----------------------------------------------------
        # Optional
        # ----------------------------------------------------

        if cls._is_optional(tp):
            return cls.from_dict(
                data,
                cls._optional_type(tp),
            )

        # ----------------------------------------------------
        # Enum
        # ----------------------------------------------------

        if (
            isinstance(tp, type)
            and issubclass(tp, IntEnum)
        ):
            return tp(int(data))

        # ----------------------------------------------------
        # String
        # ----------------------------------------------------

        if tp is str:
            return str(data)

        # ----------------------------------------------------
        # Bool
        # ----------------------------------------------------

        if tp is bool:
            return bool(data)

        # ----------------------------------------------------
        # Int
        # ----------------------------------------------------

        if tp is int:
            return int(data)

        # ----------------------------------------------------
        # Float
        # ----------------------------------------------------

        if tp is float:
            return float(data)

        # ----------------------------------------------------
        # List
        # ----------------------------------------------------

        if cls._is_list(tp):
            item_type = cls._list_type(tp)

            return [
                cls.from_dict(item, item_type)
                for item in data
            ]

        # ----------------------------------------------------
        # Dictionary
        # ----------------------------------------------------

        if cls._is_dict(tp):
            key_type, value_type = cls._dict_types(tp)

            return {
                cls.from_dict(key, key_type):
                cls.from_dict(value, value_type)
                for key, value in data.items()
            }

        # ----------------------------------------------------
        # Dataclass
        # ----------------------------------------------------

        if isinstance(tp, type) and is_dataclass(tp):
            try:
                hints = get_type_hints(tp)
            except Exception:
                hints = {}

            kwargs = {}

            for f in fields(tp):
                field_type = hints.get(f.name, f.type)

                if f.name in data:
                    kwargs[f.name] = cls.from_dict(
                        data[f.name],
                        field_type,
                    )

            return tp(**kwargs)

        return data

    # ========================================================
    # JSON File
    # ========================================================

    @classmethod
    def load_json(cls, filename: str, target_type):
        with open(filename, "r", encoding="utf-8") as f:
            data = json.load(f)

        return cls.from_dict(data, target_type)

    # --------------------------------------------------------

    @classmethod
    def dump_json(cls, filename: str, value, *, indent=4):
        with open(filename, "w", encoding="utf-8") as f:
            json.dump(cls.to_dict(value), f, ensure_ascii=False, indent=indent)


# ============================================================
# Convenience
# ============================================================


def pack(value):
    return MemoryPack.pack(value)


def unpack(data, target_type):
    return MemoryPack.unpack(data, target_type)


def load(filename, target_type):
    return MemoryPack.load(filename, target_type)


def dump(filename, value):
    return MemoryPack.dump(filename, value)


def to_dict(value):
    return MemoryPack.to_dict(value)
