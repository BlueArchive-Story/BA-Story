import { getDataDBJson } from "../../../shared/data/database.ts";

/** Reads a ScenarioScript record. Missing/invalid records are represented by null. */
export function getScenarioScriptData(groupId) {
  try {
    const data = getDataDBJson(`ScenarioScript/${groupId}.json`);
    return Array.isArray(data?.content) ? data : null;
  } catch {
    return null;
  }
}
