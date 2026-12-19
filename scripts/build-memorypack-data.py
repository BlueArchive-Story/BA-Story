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


def build_database(entries: list[tuple[str, object, str]], output_file: Path, schema_file: Path, scenario: bool) -> dict:
    directory_schemas = {}
    file_schemas = {}
    if scenario:
        combined = None
        for relative_path, value, _ in entries:
            current = infer_schema(value)
            combined = current if combined is None else merge_schema(combined, current)
        directory_schemas[SCENARIO_DIRECTORY] = combined
    else:
        for relative_path, value, _ in entries:
            file_schemas[relative_path] = infer_schema(value)

    packed_files = []
    raw_bytes = 0
    packed_bytes = 0
    for relative_path, value, content in entries:
        schema = directory_schemas[SCENARIO_DIRECTORY] if scenario else file_schemas[relative_path]
        packed = MemoryPack.serialize_json(value, schema)
        packed_files.append((relative_path, packed))
        raw_bytes += len(content.encode("utf-8"))
        packed_bytes += len(packed)

    schema_base = {
        "format": FORMAT,
        "formatVersion": FORMAT_VERSION,
        "directories": directory_schemas,
        "files": file_schemas,
    }
    schema_canonical = json.dumps(schema_base, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
    schema_hash = hashlib.sha256(schema_canonical).hexdigest()

    writer = Writer()
    writer.write(MAGIC)
    writer.int32(FORMAT_VERSION)
    MemoryPack._write_string(writer, schema_hash)
    writer.int32(len(packed_files))

    for relative_path, packed in packed_files:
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

    return {
        "fileCount": len(packed_files),
        "rawBytes": raw_bytes,
        "packedBytes": packed_bytes,
        "packBytes": output_file.stat().st_size,
        "schemaHash": schema_hash,
    }


def main() -> None:
    if len(sys.argv) != 7:
        raise SystemExit("用法：python scripts/build-memorypack-data.py <source-dir> <main-pack> <scenario-pack> <main-schema> <scenario-schema> <stats-json>")

    source_dir = Path(sys.argv[1]).resolve()
    main_output = Path(sys.argv[2]).resolve()
    scenario_output = Path(sys.argv[3]).resolve()
    main_schema_file = Path(sys.argv[4]).resolve()
    scenario_schema_file = Path(sys.argv[5]).resolve()
    stats_file = Path(sys.argv[6]).resolve()

    if not source_dir.is_dir():
        raise FileNotFoundError(f"数据源目录不存在：{source_dir}")

    paths = collect_json_files(source_dir)
    localize_file = source_dir / "LocalizeExcel.json"
    if not localize_file.is_file():
        raise FileNotFoundError(f"请将 LocalizeExcel.json 直接放入 DB 数据源目录：{localize_file}")

    path_entries = [(path, normalize_path(path.relative_to(source_dir).as_posix())) for path in paths]
    path_entries.sort(key=lambda entry: entry[1].casefold())

    groups = {"main": [], "scenario": []}
    folded_paths = set()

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

        is_scenario = relative_path.split("/", 1)[0].casefold() == SCENARIO_DIRECTORY.casefold() and "/" in relative_path
        groups["scenario" if is_scenario else "main"].append((relative_path, value, content))

    if not any(relative_path == "LocalizeExcel.json" for relative_path, _, _ in groups["main"]):
        raise FileNotFoundError("数据源目录根目录缺少 LocalizeExcel.json。")
    if not groups["main"]:
        raise ValueError("普通 JSON 数据库不能为空。")
    if not groups["scenario"]:
        raise ValueError("ScenarioScript 数据库不能为空，请检查数据源目录。")

    main_stats = build_database(groups["main"], main_output, main_schema_file, False)
    scenario_stats = build_database(groups["scenario"], scenario_output, scenario_schema_file, True)
    stats = {"main": main_stats, "scenario": scenario_stats}
    stats_file.parent.mkdir(parents=True, exist_ok=True)
    stats_file.write_text(json.dumps(stats, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

    total_raw = main_stats["rawBytes"] + scenario_stats["rawBytes"]
    total_packed = main_stats["packedBytes"] + scenario_stats["packedBytes"]
    ratio = total_packed / total_raw * 100 if total_raw else 0
    print(f"普通 JSON 文件数：{main_stats['fileCount']}")
    print(f"ScenarioScript 文件数：{scenario_stats['fileCount']}")
    print(f"原始 JSON：{total_raw / 1024 / 1024:.2f} MiB")
    print(f"MemoryPack 文件数据：{total_packed / 1024 / 1024:.2f} MiB")
    print(f"MemoryPack 相对 JSON 体积：{ratio:.2f}%")
    print(f"普通 JSON 数据包：{main_output.stat().st_size / 1024 / 1024:.2f} MiB")
    print(f"ScenarioScript 数据包：{scenario_output.stat().st_size / 1024 / 1024:.2f} MiB")
    print(f"普通 JSON 结构配置：{main_schema_file}")
    print(f"ScenarioScript 结构配置：{scenario_schema_file}")


if __name__ == "__main__":
    main()
