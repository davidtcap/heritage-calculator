"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import type { Recipient } from "@/lib/storage/types"

export interface RecipientFormErrors {
  name?: string
  relationship?: string
  age?: string
  annualIncome?: string
  filingStatus?: string
  existingAssets?: string
  annualGiftAmount?: string
}

export function validateRecipient(
  recipient: Omit<Recipient, "id">
): RecipientFormErrors {
  const errors: RecipientFormErrors = {}

  if (!recipient.name || recipient.name.trim().length === 0) {
    errors.name = "Name is required"
  }

  if (!recipient.relationship) {
    errors.relationship = "Relationship is required"
  }

  if (
    !Number.isInteger(recipient.age) ||
    recipient.age < 1 ||
    recipient.age > 120
  ) {
    errors.age = "Age must be a positive integer between 1 and 120"
  }

  if (recipient.annualIncome < 0 || isNaN(recipient.annualIncome)) {
    errors.annualIncome = "Annual income must be a non-negative number"
  }

  if (!recipient.filingStatus) {
    errors.filingStatus = "Filing status is required"
  }

  if (recipient.existingAssets < 0 || isNaN(recipient.existingAssets)) {
    errors.existingAssets = "Existing assets must be a non-negative number"
  }

  if (recipient.annualGiftAmount < 0 || isNaN(recipient.annualGiftAmount)) {
    errors.annualGiftAmount = "Annual gift amount must be a non-negative number"
  }

  return errors
}

interface RecipientFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (recipient: Omit<Recipient, "id">) => void
  editingRecipient?: Recipient | null
}

const defaultRecipient: Omit<Recipient, "id"> = {
  name: "",
  relationship: "child",
  age: 0,
  annualIncome: 0,
  filingStatus: "single",
  existingAssets: 0,
  annualGiftAmount: 19000,
}

export function RecipientForm({
  open,
  onOpenChange,
  onSave,
  editingRecipient,
}: RecipientFormProps) {
  const [formData, setFormData] = React.useState<Omit<Recipient, "id">>(defaultRecipient)
  const [errors, setErrors] = React.useState<RecipientFormErrors>({})

  React.useEffect(() => {
    if (open) {
      if (editingRecipient) {
        const { id: _id, ...rest } = editingRecipient
        setFormData(rest)
      } else {
        setFormData(defaultRecipient)
      }
      setErrors({})
    }
  }, [open, editingRecipient])

  const handleNumberChange = (
    field: keyof Omit<Recipient, "id">,
    value: string,
    isInteger = false
  ) => {
    const parsed = isInteger ? parseInt(value, 10) : parseFloat(value)
    const num = isNaN(parsed) ? 0 : parsed
    setFormData((prev) => ({ ...prev, [field]: num }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const validationErrors = validateRecipient(formData)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }
    onSave(formData)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editingRecipient ? "Edit Recipient" : "Add Recipient"}
          </DialogTitle>
          <DialogDescription>
            {editingRecipient
              ? "Update the recipient's information."
              : "Add a new recipient to your gifting scenario."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="recipient-name">Name</Label>
            <Input
              id="recipient-name"
              type="text"
              placeholder="e.g. John"
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "recipient-name-error" : undefined}
            />
            {errors.name && (
              <p id="recipient-name-error" className="text-sm text-destructive">
                {errors.name}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Relationship */}
            <div className="space-y-2">
              <Label htmlFor="recipient-relationship">Relationship</Label>
              <Select
                value={formData.relationship}
                onValueChange={(val: string | null) => {
                  if (val) {
                    setFormData((prev) => ({
                      ...prev,
                      relationship: val as "child" | "grandchild",
                    }))
                  }
                }}
                items={[
                  { value: "child", label: "Child" },
                  { value: "grandchild", label: "Grandchild" },
                ]}
              >
                <SelectTrigger id="recipient-relationship" className="w-full">
                  <SelectValue placeholder="Select relationship" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="child">Child</SelectItem>
                  <SelectItem value="grandchild">Grandchild</SelectItem>
                </SelectContent>
              </Select>
              {errors.relationship && (
                <p className="text-sm text-destructive">{errors.relationship}</p>
              )}
            </div>

            {/* Age */}
            <div className="space-y-2">
              <Label htmlFor="recipient-age">Age</Label>
              <Input
                id="recipient-age"
                type="number"
                min={1}
                max={120}
                step={1}
                placeholder="e.g. 25"
                value={formData.age ?? ""}
                onChange={(e) => handleNumberChange("age", e.target.value, true)}
                aria-invalid={!!errors.age}
                aria-describedby={errors.age ? "recipient-age-error" : undefined}
              />
              {errors.age && (
                <p id="recipient-age-error" className="text-sm text-destructive">
                  {errors.age}
                </p>
              )}
            </div>

            {/* Annual Income */}
            <div className="space-y-2">
              <Label htmlFor="recipient-income">Annual Income ($)</Label>
              <Input
                id="recipient-income"
                type="number"
                min={0}
                step={1000}
                placeholder="e.g. 75000"
                value={formData.annualIncome ?? ""}
                onChange={(e) => handleNumberChange("annualIncome", e.target.value)}
                aria-invalid={!!errors.annualIncome}
                aria-describedby={
                  errors.annualIncome ? "recipient-income-error" : undefined
                }
              />
              {errors.annualIncome && (
                <p id="recipient-income-error" className="text-sm text-destructive">
                  {errors.annualIncome}
                </p>
              )}
            </div>

            {/* Filing Status */}
            <div className="space-y-2">
              <Label htmlFor="recipient-filing-status">Filing Status</Label>
              <Select
                value={formData.filingStatus}
                onValueChange={(val: string | null) => {
                  if (val) {
                    setFormData((prev) => ({
                      ...prev,
                      filingStatus: val as "single" | "married",
                    }))
                  }
                }}
                items={[
                  { value: "single", label: "Single" },
                  { value: "married", label: "Married" },
                ]}
              >
                <SelectTrigger id="recipient-filing-status" className="w-full">
                  <SelectValue placeholder="Select filing status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="single">Single</SelectItem>
                  <SelectItem value="married">Married</SelectItem>
                </SelectContent>
              </Select>
              {errors.filingStatus && (
                <p className="text-sm text-destructive">{errors.filingStatus}</p>
              )}
            </div>

            {/* Existing Assets */}
            <div className="space-y-2">
              <Label htmlFor="recipient-assets">Existing Assets ($)</Label>
              <Input
                id="recipient-assets"
                type="number"
                min={0}
                step={1000}
                placeholder="e.g. 50000"
                value={formData.existingAssets ?? ""}
                onChange={(e) =>
                  handleNumberChange("existingAssets", e.target.value)
                }
                aria-invalid={!!errors.existingAssets}
                aria-describedby={
                  errors.existingAssets ? "recipient-assets-error" : undefined
                }
              />
              {errors.existingAssets && (
                <p id="recipient-assets-error" className="text-sm text-destructive">
                  {errors.existingAssets}
                </p>
              )}
            </div>

            {/* Annual Gift Amount */}
            <div className="space-y-2">
              <Label htmlFor="recipient-gift">Annual Gift Amount ($)</Label>
              <Input
                id="recipient-gift"
                type="number"
                min={0}
                step={1000}
                placeholder="e.g. 19000"
                value={formData.annualGiftAmount ?? ""}
                onChange={(e) =>
                  handleNumberChange("annualGiftAmount", e.target.value)
                }
                aria-invalid={!!errors.annualGiftAmount}
                aria-describedby={
                  errors.annualGiftAmount ? "recipient-gift-error" : undefined
                }
              />
              {errors.annualGiftAmount && (
                <p id="recipient-gift-error" className="text-sm text-destructive">
                  {errors.annualGiftAmount}
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" />}>
              Cancel
            </DialogClose>
            <Button type="submit">
              {editingRecipient ? "Update" : "Add"} Recipient
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
