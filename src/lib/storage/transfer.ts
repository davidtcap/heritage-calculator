import { z } from 'zod'
import type { Scenario } from './types'
import { scenarioSchema } from './schema'

export const EXPORT_FORMAT = 'heritage-calculator/scenarios'
export const EXPORT_VERSION = 1

const exportEnvelopeSchema = z.object({
  format: z.literal(EXPORT_FORMAT),
  version: z.number(),
  exportedAt: z.string(),
  scenarios: z.array(scenarioSchema),
})

export interface ImportResult {
  scenarios: Scenario[]
  /** Number of entries that failed validation and were skipped. */
  skipped: number
}

/**
 * Serialize scenarios into a versioned, human-readable JSON export string.
 */
export function serializeScenarios(scenarios: Scenario[]): string {
  const envelope = {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    scenarios,
  }
  return JSON.stringify(envelope, null, 2)
}

/**
 * Parse and validate an import payload. Accepts either the versioned envelope
 * produced by {@link serializeScenarios} or a bare array of scenarios.
 * Invalid individual scenarios are skipped rather than failing the whole import.
 * Throws only when the JSON is unparseable or the shape is entirely unusable.
 */
export function parseScenariosImport(json: string): ImportResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error('File is not valid JSON.')
  }

  const rawList = extractScenarioList(parsed)
  if (rawList === null) {
    throw new Error('Unrecognized file format.')
  }

  const scenarios: Scenario[] = []
  let skipped = 0
  for (const entry of rawList) {
    const result = scenarioSchema.safeParse(entry)
    if (result.success) {
      scenarios.push(result.data as Scenario)
    } else {
      skipped += 1
    }
  }

  if (scenarios.length === 0) {
    throw new Error('No valid scenarios found in file.')
  }

  return { scenarios, skipped }
}

function extractScenarioList(parsed: unknown): unknown[] | null {
  const envelope = exportEnvelopeSchema.safeParse(parsed)
  if (envelope.success) {
    return envelope.data.scenarios
  }
  if (Array.isArray(parsed)) {
    return parsed
  }
  return null
}
