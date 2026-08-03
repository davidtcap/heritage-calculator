"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import {
  SaveIcon,
  FolderOpenIcon,
  Trash2Icon,
  FileIcon,
  FilePlusIcon,
  DownloadIcon,
  UploadIcon,
} from "lucide-react"
import { toast } from "sonner"
import {
  LocalStorageAdapter,
  serializeScenarios,
  parseScenariosImport,
} from "@/lib/storage"
import type { Scenario, Recipient } from "@/lib/storage/types"
import type { DonorProfile } from "./DonorProfileForm"
import type { GiftingStrategy } from "./GiftingStrategyForm"
import type { SimulationParams } from "./SimulationParamsForm"

export interface ScenarioFormState {
  donor: DonorProfile
  recipients: Recipient[]
  strategy: GiftingStrategy
  simParams: SimulationParams
}

interface ScenarioManagerProps {
  currentScenarioId: string | null
  onScenarioChange: (id: string | null) => void
  formState: ScenarioFormState
  onLoadScenario: (scenario: Scenario) => void
  hasValidationErrors?: boolean
  onNewScenario?: () => void
}

const adapter = new LocalStorageAdapter()

export function ScenarioManager({
  currentScenarioId,
  onScenarioChange,
  formState,
  onLoadScenario,
  hasValidationErrors = false,
  onNewScenario,
}: ScenarioManagerProps) {
  const [scenarios, setScenarios] = React.useState<Scenario[]>([])
  const [scenarioName, setScenarioName] = React.useState("")
  const [deleteTarget, setDeleteTarget] = React.useState<Scenario | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  // Load scenarios on mount and when they change
  const refreshScenarios = React.useCallback(() => {
    setScenarios(adapter.getScenarios())
  }, [])

  React.useEffect(() => {
    refreshScenarios()
  }, [refreshScenarios])

  // When loading an existing scenario, populate the name field
  React.useEffect(() => {
    if (currentScenarioId) {
      const scenario = adapter.getScenario(currentScenarioId)
      if (scenario) {
        setScenarioName(scenario.name)
      }
    }
  }, [currentScenarioId])

  const handleNewScenario = () => {
    adapter.setActiveScenarioId(null)
    onScenarioChange(null)
    setScenarioName("")
    if (onNewScenario) {
      onNewScenario()
    }
  }

  const handleSave = () => {
    if (!scenarioName.trim()) {
      toast.error("Please enter a scenario name")
      return
    }

    if (hasValidationErrors) {
      toast.warning("Please fix all validation errors before saving")
      return
    }

    const now = new Date().toISOString()
    let scenarioId = currentScenarioId

    if (scenarioId) {
      // Update existing scenario
      const existing = adapter.getScenario(scenarioId)
      const scenario: Scenario = {
        id: scenarioId,
        name: scenarioName.trim(),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        donor: formState.donor,
        recipients: formState.recipients,
        giftingStrategy: formState.strategy,
        simulationParams: formState.simParams,
      }
      adapter.saveScenario(scenario)
    } else {
      // Create new scenario
      scenarioId = crypto.randomUUID()
      const scenario: Scenario = {
        id: scenarioId,
        name: scenarioName.trim(),
        createdAt: now,
        updatedAt: now,
        donor: formState.donor,
        recipients: formState.recipients,
        giftingStrategy: formState.strategy,
        simulationParams: formState.simParams,
      }
      adapter.saveScenario(scenario)
    }

    adapter.setActiveScenarioId(scenarioId)
    onScenarioChange(scenarioId)
    refreshScenarios()
    toast.success("Scenario saved successfully")
  }

  const handleLoad = (scenario: Scenario) => {
    onLoadScenario(scenario)
    adapter.setActiveScenarioId(scenario.id)
    onScenarioChange(scenario.id)
    setScenarioName(scenario.name)
  }

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return

    const wasActive = currentScenarioId === deleteTarget.id
    adapter.deleteScenario(deleteTarget.id)

    if (wasActive) {
      onScenarioChange(null)
      setScenarioName("")
    }

    setDeleteTarget(null)
    refreshScenarios()
    toast.success("Scenario deleted")
  }

  const handleExport = () => {
    const all = adapter.getScenarios()
    if (all.length === 0) {
      toast.error("No scenarios to export")
      return
    }
    const json = serializeScenarios(all)
    const blob = new Blob([json], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    const stamp = new Date().toISOString().slice(0, 10)
    link.href = url
    link.download = `heritage-scenarios-${stamp}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast.success(
      `Exported ${all.length} scenario${all.length !== 1 ? "s" : ""}`
    )
  }

  const handleImportClick = () => {
    fileInputRef.current?.click()
  }

  const handleImportFile = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0]
    // Reset so selecting the same file again re-triggers change
    event.target.value = ""
    if (!file) return

    try {
      const text = await file.text()
      const { scenarios: imported, skipped } = parseScenariosImport(text)
      const now = new Date().toISOString()
      // Assign fresh ids so imports never overwrite existing scenarios
      for (const scenario of imported) {
        adapter.saveScenario({
          ...scenario,
          id: crypto.randomUUID(),
          updatedAt: now,
        })
      }
      refreshScenarios()
      toast.success(
        `Imported ${imported.length} scenario${imported.length !== 1 ? "s" : ""}` +
          (skipped > 0 ? ` (${skipped} skipped)` : "")
      )
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to import scenarios"
      )
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Scenario Management</CardTitle>
        <CardDescription>
          Save, load, and manage your gifting scenarios.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Save Section */}
        <div className="flex items-end gap-3">
          <div className="flex-1 space-y-2">
            <Label htmlFor="scenario-name">Scenario Name</Label>
            <Input
              id="scenario-name"
              type="text"
              placeholder="Enter scenario name"
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
            />
          </div>
          <Button onClick={handleSave}>
            <SaveIcon data-icon="inline-start" />
            Save Scenario
          </Button>
          {onNewScenario && (
            <Button variant="outline" onClick={handleNewScenario}>
              <FilePlusIcon data-icon="inline-start" />
              New Scenario
            </Button>
          )}
        </div>

        {/* Saved Scenarios List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-base font-medium">Saved Scenarios</Label>
            <div className="flex shrink-0 gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
                disabled={scenarios.length === 0}
              >
                <DownloadIcon data-icon="inline-start" />
                Export
              </Button>
              <Button variant="outline" size="sm" onClick={handleImportClick}>
                <UploadIcon data-icon="inline-start" />
                Import
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                aria-label="Import scenarios from JSON file"
                onChange={handleImportFile}
              />
            </div>
          </div>
          {scenarios.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-6 text-center">
              <FileIcon className="mb-2 size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                No saved scenarios yet
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {scenarios.map((scenario) => (
                <div
                  key={scenario.id}
                  className={`flex items-center justify-between rounded-lg border p-3 ${
                    currentScenarioId === scenario.id
                      ? "border-primary bg-primary/5"
                      : ""
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{scenario.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {scenario.recipients.length} recipient{scenario.recipients.length !== 1 ? "s" : ""} ·
                      Updated {new Date(scenario.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="ml-2 flex shrink-0 gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleLoad(scenario)}
                      aria-label={`Load ${scenario.name}`}
                    >
                      <FolderOpenIcon data-icon="inline-start" />
                      Load
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setDeleteTarget(scenario)}
                      aria-label={`Delete ${scenario.name}`}
                    >
                      <Trash2Icon className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Scenario</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.name}
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" />}>
              Cancel
            </DialogClose>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              Confirm Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
