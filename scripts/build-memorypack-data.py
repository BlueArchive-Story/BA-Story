from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from memorypack import MemoryPack, Writer

MAGIC = b"BAMPMDB2"
FORMAT = "BA-MEMORYPACK-JSON-SCHEMA"
FORMAT_VERSION = 2
SCENARIO_DIRECTORY = "ScenarioScript"


def normalize_path(value: str) -> str:
    return value.replace("\\", "/").lstrip("/")


def optional_schema(schema: dict) -> dict:
    if schema.get("type") == "optional":
        return schema
    return {"type": "optional", "inner": schema}


def unwrap_optional(schema: dict) -> tuple[dict, bool]:
    if schema.get("type") == "optional":
        return schema["inner"], True
    return schema, False


def schema_key(schema: dict) -> str:
    return json.dumps(schema, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def infer_schema(value) -> dict:
    if value is None:
        return {"type": "null"}
    if isinstance(value, bool):
        return {"type": "bool"}
    if isinstance(value, int):
        if -(2 ** 31) <= value < 2 ** 31:
            return {"type": "int32"}
        if -(2 ** 63) <= value < 2 ** 63:
            return {"type": "int64"}
        return {"type": "float64"}
    if isinstance(value, float):
        return {"type": "float64"}
    if isinstance(value, str):
        return {"type": "string"}
    if isinstance(value, list):
        item_schema = {"type": "any"}
        if value:
            item_schema = infer_schema(value[0])
            for item in value[1:]:
                item_schema = merge_schema(item_schema, infer_schema(item))
        return {"type": "array", "item": item_schema}
    if isinstance(value, dict):
        if len(value) > 249:
            values = iter(value.values())
            first = next(values, None)
            value_schema = infer_schema(first) if value else {"type": "any"}
            for item in values:
                value_schema = merge_schema(value_schema, infer_schema(item))
            return {"type": "map", "value": value_schema}
        return {
            "type": "object",
            "fields": [
                {"name": str(key), "schema": infer_schema(item), "optional": False}
                for key, item in value.items()
            ],
        }
    raise TypeError(f"Unsupported JSON value type: {type(value).__name__}")


def compatible_schemas(left: dict, right: dict) -> bool:
    left_type = left["type"]
    right_type = right["type"]
    if left_type == "any" or right_type == "any":
        return True
    if left_type == right_type:
        return left_type in {"null", "bool", "int32", "int64", "float64", "string", "array", "object", "map"}
    if {left_type, right_type} in ({"int32", "int64"}, {"int32", "float64"}, {"int64", "float64"}):
        return True
    return False


def merge_schema(left: dict, right: dict) -> dict:
    left_base, left_nullable = unwrap_optional(left)
    right_base, right_nullable = unwrap_optional(right)
    nullable = left_nullable or right_nullable
    left_type = left_base["type"]
    right_type = right_base["type"]

    if left_type == "null":
        return {"type": "null"} if right_type == "null" else optional_schema(right_base)
    if right_type == "null":
        return optional_schema(left_base)

    if left_type == "union" or right_type == "union":
        candidates = (left_base["variants"] if left_type == "union" else [left_base]) + (right_base["variants"] if right_type == "union" else [right_base])
        variants = []
        for candidate in candidates:
            for index, existing in enumerate(variants):
                if compatible_schemas(existing, candidate):
                    variants[index] = merge_schema(existing, candidate)
                    break
            else:
                variants.append(candidate)
        variants.sort(key=schema_key)
        merged = variants[0] if len(variants) == 1 else {"type": "union", "variants": variants}
    elif left_type == "any":
        merged = right_base
    elif right_type == "any":
        merged = left_base
    elif left_type == right_type == "int32":
        merged = left_base
    elif {left_type, right_type} == {"int32", "int64"}:
        merged = {"type": "int64"}
    elif left_type == right_type == "array":
        merged = {"type": "array", "item": merge_schema(left_base["item"], right_base["item"])}
    elif left_type == right_type == "object":
        left_fields = left_base["fields"]
        right_fields = right_base["fields"]
        left_map = {field["name"]: field for field in left_fields}
        right_map = {field["name"]: field for field in right_fields}
        merged_fields = []
        for field in left_fields:
            other = right_map.get(field["name"])
            merged_fields.append({
                "name": field["name"],
                "schema": merge_schema(field["schema"], other["schema"]) if other else field["schema"],
                "optional": field.get("optional", False) or other is None or other.get("optional", False),
            })
        for field in right_fields:
            if field["name"] not in left_map:
                merged_fields.append({
                    "name": field["name"],
                    "schema": field["schema"],
                    "optional": True,
                })
        if len(merged_fields) > 249:
            value_schema = merged_fields[0]["schema"]
            for field in merged_fields[1:]:
                value_schema = merge_schema(value_schema, field["schema"])
            merged = {"type": "map", "value": value_schema}
        else:
            merged = {"type": "object", "fields": merged_fields}
    elif left_type == right_type == "map":
        merged = {"type": "map", "value": merge_schema(left_base["value"], right_base["value"])}
    elif left_type == right_type:
        merged = left_base
    elif {left_type, right_type} in ({"int32", "float64"}, {"int64", "float64"}):
        merged = {"type": "float64"}
    else:
        merged = {"type": "union", "variants": sorted([left_base, right_base], key=schema_key)}

    return optional_schema(merged) if nullable else merged


def collect_json_files(source: Path) -> list[Path]:
    return sorted(path for path in source.rglob("*") if path.is_file() and path.suffix.lower() == ".json")


def validate_localize_excel(value) -> None:
    fields = ["Key", "Kr", "Jp", "Th", "Tw", "En", "Cn"]
    if not isinstance(value, list):
        raise ValueError("LocalizeExcel.json 必须是数组。")
    seen_keys = set()
    for index, record in enumerate(value):
        if not isinstance(record, dict) or list(record.keys()) != fields:
            raise ValueError(f"LocalizeExcel.json 第 {index + 1} 条记录必须严格包含字段：{', '.join(fields)}。")
        key = record["Key"]
        if isinstance(key, bool) or not isinstance(key, int):
            raise ValueError(f"LocalizeExcel.json 第 {index + 1} 条记录的 Key 必须是整数。")
        if key in seen_keys:
            raise ValueError(f"LocalizeExcel.json 存在重复 Key：{key}。")
        seen_keys.add(key)
        for field in fields[1:]:
            if not isinstance(record[field], str):
                raise ValueError(f"LocalizeExcel.json 第 {index + 1} 条记录的 {field} 必须是字符串。")


def main() -> None:
    if len(sys.argv) != 4:
        raise SystemExit("用法：python scripts/build-memorypack-data.py <data-source-dir> <output-pack-file> <schema-output-file>")

    source_dir = Path(sys.argv[1]).resolve()
    output_file = Path(sys.argv[2]).resolve()
    schema_file = Path(sys.argv[3]).resolve()

    if not source_dir.is_dir():
        raise FileNotFoundError(f"数据源目录不存在：{source_dir}")

    paths = collect_json_files(source_dir)
    localize_file = source_dir / "LocalizeExcel.json"
    if not localize_file.is_file():
        raise FileNotFoundError(f"请将 LocalizeExcel.json 直接放入 DB 数据源目录：{localize_file}")
    path_entries = [(path, normalize_path(path.relative_to(source_dir).as_posix())) for path in paths]
    path_entries.sort(key=lambda entry: entry[1].casefold())

    entries = []
    directory_schemas = {}
    file_schemas = {}
    folded_paths = set()
    raw_bytes = 0
    scenario_file_count = 0

    for path, relative_path in path_entries:
        folded = relative_path.casefold()
        if folded in folded_paths:
            raise ValueError(f"发现大小写冲突的 JSON 路径：{relative_path}")
        folded_paths.add(folded)

        content = path.read_text(encoding="utf-8-sig")
        value = json.loads(content, parse_constant=lambda token: (_ for _ in ()).throw(ValueError(f"非标准 JSON 数值：{token}")))
        if relative_path.casefold() == "localizeexcel.json":
            if relative_path != "LocalizeExcel.json":
                raise ValueError("本地化文件必须使用准确文件名 LocalizeExcel.json，并放在数据源目录根目录。")
            validate_localize_excel(value)
        schema = infer_schema(value)
        directory_name = relative_path.split("/", 1)[0]

        if directory_name.casefold() == SCENARIO_DIRECTORY.casefold() and "/" in relative_path:
            current = directory_schemas.get(SCENARIO_DIRECTORY)
            directory_schemas[SCENARIO_DIRECTORY] = schema if current is None else merge_schema(current, schema)
            scenario_file_count += 1
        else:
            file_schemas[relative_path] = schema

        entries.append((relative_path, value))
        raw_bytes += len(content.encode("utf-8"))

    if not any(relative_path == "LocalizeExcel.json" for relative_path, _ in entries):
        raise FileNotFoundError("数据源目录根目录缺少 LocalizeExcel.json。")

    files = []
    packed_bytes = 0
    for relative_path, value in entries:
        directory_name = relative_path.split("/", 1)[0]
        schema = directory_schemas[SCENARIO_DIRECTORY] if directory_name.casefold() == SCENARIO_DIRECTORY.casefold() and "/" in relative_path else file_schemas[relative_path]
        packed = MemoryPack.serialize_json(value, schema)
        files.append((relative_path, packed))
        packed_bytes += len(packed)

    writer = Writer()
    schema_base = {
        "format": FORMAT,
        "formatVersion": FORMAT_VERSION,
        "directories": directory_schemas,
        "files": file_schemas,
    }
    schema_canonical = json.dumps(schema_base, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
    schema_hash = hashlib.sha256(schema_canonical).hexdigest()

    writer.write(MAGIC)
    writer.int32(FORMAT_VERSION)
    MemoryPack._write_string(writer, schema_hash)
    writer.int32(len(files))

    for relative_path, packed in files:
        MemoryPack._write_string(writer, relative_path)
        writer.int32(len(packed))
        writer.write(packed)

    output_file.parent.mkdir(parents=True, exist_ok=True)
    output_file.write_bytes(writer.bytes())

    schema_document = {
        **schema_base,
        "schemaHash": schema_hash,
    }
    schema_file.parent.mkdir(parents=True, exist_ok=True)
    schema_file.write_text(json.dumps(schema_document, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    ratio = packed_bytes / raw_bytes * 100 if raw_bytes else 0
    print(f"JSON 文件数：{len(files)}（包含 LocalizeExcel.json）")
    print(f"ScenarioScript 文件数：{scenario_file_count}")
    print(f"ScenarioScript 共用结构数：{len(directory_schemas)}")
    print(f"其他 JSON 独立结构数：{len(file_schemas)}")
    print(f"原始 JSON：{raw_bytes / 1024 / 1024:.2f} MiB")
    print(f"MemoryPack 文件数据：{packed_bytes / 1024 / 1024:.2f} MiB")
    print(f"MemoryPack 相对 JSON 体积：{ratio:.2f}%")
    print(f"MemoryPack 数据包：{output_file.stat().st_size / 1024 / 1024:.2f} MiB")
    print(f"结构配置：{schema_file}")


if __name__ == "__main__":
    main()
