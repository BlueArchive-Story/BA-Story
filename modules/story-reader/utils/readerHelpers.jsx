import React from "react";
import { READER_TEXTS } from "../text.js";

export function renderSearchHighlight(value, query) {
  const text = String(value || "");
  const keyword = String(query || "").trim();
  if (!keyword) return text;
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return parts.map((part, index) => part.toLocaleLowerCase() === keyword.toLocaleLowerCase() ? <mark className="reader-search-hit" key={`${index}-${part}`}>{part}</mark> : <React.Fragment key={`${index}-${part}`}>{part}</React.Fragment>);
}

export function formatEpisodeNumber(number, language = "cn") {
  const template = (READER_TEXTS[language] || READER_TEXTS.cn).episodeNumber;
  return template.replace("{number}", String(Number(number) || 1));
}

export function groupSelectionBranches(sourceLines, optionLabel = READER_TEXTS.cn.option) {
  const output = [];
  let clusterId = 0;
  for (let index = 0; index < sourceLines.length;) {
    const marker = sourceLines[index];
    if (marker?.type !== "selectionMarker" || !(Number(marker.selectionGroup) > 0)) {
      if (marker?.type !== "selectionMarker") output.push(marker);
      index += 1;
      continue;
    }
    const branches = [];
    while (index < sourceLines.length && sourceLines[index]?.type === "selectionMarker" && Number(sourceLines[index].selectionGroup) > 0) {
      const group = Number(sourceLines[index].selectionGroup);
      index += 1;
      const branchLines = [];
      while (index < sourceLines.length && sourceLines[index]?.type !== "selectionMarker") branchLines.push(sourceLines[index++]);
      branches.push({ group, lines: branchLines });
      if (sourceLines[index]?.type === "selectionMarker" && Number(sourceLines[index].selectionGroup) === 0) { index += 1; break; }
    }
    if (!branches.some((branch) => branch.lines.some((line) => line.type === "line" || line.type === "option"))) continue;
    const optionLines = [];
    while (output.length && output[output.length - 1]?.type === "option") optionLines.unshift(output.pop());
    const optionByIndex = new Map(optionLines.map((line, optionIndex) => [Number(line.optionIndex) || optionIndex + 1, line]));
    clusterId += 1;
    branches.forEach((branch, branchIndex) => {
      const optionSource = optionByIndex.get(branch.group) || optionLines[branchIndex] || null;
      output.push({ type: "branchStart", label: `${optionLabel} ${branchIndex + 1}`, branchCluster: clusterId, selectionGroup: branch.group, optionGroupId: optionSource?.groupId });
      if (optionSource) output.push({ ...optionSource, type: "line", branchCluster: clusterId, isOptionLine: true, autoPlayEligible: false, voiceUrls: null });
      branch.lines.forEach((line) => output.push({ ...line, branchCluster: clusterId, autoPlayEligible: branchIndex === 0 }));
    });
    output.push({ type: "branchEnd", branchCluster: clusterId, selectionGroup: branches[branches.length - 1]?.group || 0 });
  }
  return output;
}

/** Tests actual text-node glyph rectangles instead of stretched flex-item boxes. */
export function isPointOverRenderedText(root, clientX, clientY) {
  if (!root || typeof document === "undefined") return false;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let textNode;
  while ((textNode = walker.nextNode())) {
    if (!String(textNode.nodeValue || "").trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(textNode);
    const hit = Array.from(range.getClientRects()).some((rect) => clientX >= rect.left - 1 && clientX <= rect.right + 1 && clientY >= rect.top - 1 && clientY <= rect.bottom + 1);
    range.detach?.();
    if (hit) return true;
  }
  return false;
}
