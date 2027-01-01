// The REDnode-free parts of the mod, bundled on their own for the smoke test.
export {
  bakeFilesOf,
  bakeFolderProject,
  bakeHash,
  bakeInput,
  bakeRemovals,
  needsPartRemovals,
  bakesIn,
  checkBake,
  deployedBakes,
  forgetInNote,
  freeBakeDir,
  fromLibraryPath,
  includeBake,
  includeClashes,
  libraryBakesIn,
  libraryPath,
  newBakeId,
  readBakeMeta,
  readNote,
  removeBake,
  scanBakes,
  settleXl,
  solidForBake,
  writeBakeMeta,
  writeRecord,
} from "./bake";
export { BridgeClient, BridgeError, defaultDotnetRoot, findBridge, isGameFolder } from "./bridge";
export { applyChange, boxCollision, collisionKey, boxOf, centreOf, copyOf, duplicate, makeGroup, membersOf, pasteOf, pickMany, pickSelection, pruneGroups, seenFromBySize, selectionUnits, standPoint, streamingFor, ungroup, upright } from "./arrange";
export { NpcList, PersonBounds, isRecord, npcEntry } from "./npcs";
export { ToolApiVersion, ToolRole, ToolWidths, findTools, readTool } from "./tools";
export { AssetIndex, IndexPrefixes, exploreSegments, kindOf } from "./index";
export { folderUnder } from "./explore";
export { addRemoval, boxAround, boxesOf, collisionPartsIn, dropRemoval, listRemovals, mergeParts, partsFor, removalOf, removeRules, replacedSectors, ruleFor } from "./removals";
export { Scene, forReader, formatOf, quaternionToYaw, readSceneFile, yawToQuaternion } from "./scene";
export { bezier, pathInWorld, pathLength, pointAt, readPath, resample, samplePath, segmentsOf, slerp, toPathSpace } from "./paths";
export { DefaultKinds, DoorClasses, KindLabels, boxHolds, decalUnderRay, boxOffCentre, isNodeKind, meshUnderRay, gatherParts, placePart, hidesLive, collisionSectors, doorActions, doorAfter, doorStateText, doorUnderRay, editCounts, editFor, editId, editsDiff, findAgain, idText, kindOfClass, looksLike, placeAgain, questWarnings, rayToSegment, readableEdits, registryId, removeNotes, sameId } from "./worldedits";
export { cleanFolderName, fileNameOf, folderIn, freeFileName, libraryConfigFile, readLibraryRoot, refOf, scanShelf, slugOf, toRecycleBin, whereIs, writeLibraryRoot } from "./scenes";
export { ModSources, NeedsNewerBridge, modArchives, sceneNeeds } from "./sources";
export { PropEnding, checkModelPath, deskDir, filePlaces, listFolder, propName, propSlug, scanModels } from "./models";
export { isTextureLine } from "./fab";
export * from "./math";
export type * from "./protocol";
export { SectorKinds, bridgeKinds, distanceToBox, distanceToMiddle, editsInSector, levelsOf, nodeMatches, nodeRows, placeOf, placesEntity, sectorHash, sectorMatches, sectorName, sectorRows, shortKind } from "./sectors";
export { checkFiles, checkSceneData, findOverlaps, groupBridgeWarnings, overlapFindings } from "./check";
export { knownFields, sceneSchema, validate } from "./schema";
